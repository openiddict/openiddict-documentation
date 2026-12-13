# Introspection and revocation <Badge type="danger" text="server" />

OpenIddict supports two endpoints that let permitted client applications and resource servers check or
revoke access and refresh tokens after they were issued. This page describes the built-in server behavior
in OpenIddict 7.10.1 with the standard handlers, client identification and endpoint permissions enabled,
unless otherwise noted:

- The **introspection endpoint** ([RFC 7662](https://datatracker.ietf.org/doc/html/rfc7662)) returns
  information about whether a token is active and, where appropriate, its metadata and claims. It is
  useful to resource servers (APIs) that need to obtain token information or check current token state,
  including when they receive reference tokens.
- The **revocation endpoint** ([RFC 7009](https://datatracker.ietf.org/doc/html/rfc7009)) allows an
  authorized caller to request invalidation of an access or refresh token before it expires, e.g. when a
  token is no longer needed. Whether an API rejects a revoked access token also depends on how the API
  validates tokens.

Both endpoints apply the same rule to decide which callers are allowed to introspect or revoke a given token.
This rule — based on the token's *presenters* and *audiences* — is described in detail below.

## Enabling the introspection and revocation endpoints <Badge type="danger" text="server" />

Like all the server endpoints (except the configuration and JSON Web Key Set endpoints), the introspection
and revocation endpoints are opt-in and must be explicitly enabled before they can be used:

Add the following endpoint URI settings to your existing OpenIddict server configuration:

```csharp
services.AddOpenIddict()
    .AddServer(options =>
    {
        options.SetIntrospectionEndpointUris("connect/introspect");
        options.SetRevocationEndpointUris("connect/revoke");
    });
```

> [!NOTE]
> The two endpoints can be enabled independently: enabling one of them doesn't enable the other.

## Allowing client applications to use the endpoints <Badge type="danger" text="server" />

With the standard application and permission checks enabled, a registered client or resource server
application must be granted the corresponding endpoint permission unless endpoint permissions are
disabled using `options.IgnoreEndpointPermissions()`.

```csharp
await manager.CreateAsync(new OpenIddictApplicationDescriptor
{
    ClientId = "resource_server",
    // Example only: load a securely generated client secret from configuration in production.
    ClientSecret = "846B62D0-DEF9-4215-A99D-86E6B6D2B283",
    Permissions =
    {
        OpenIddictConstants.Permissions.Endpoints.Introspection,
        OpenIddictConstants.Permissions.Endpoints.Revocation
    }
});
```

> [!TIP]
> For more information about permissions, read [Application permissions](application-permissions.md).

No grant type permission is required to use these endpoints: Grant type permissions govern the grant
types a client is allowed to use; they are not endpoint permissions.

## Token storage requirement <Badge type="danger" text="server" />

By default, OpenIddict creates token entries in the token store. When token storage is enabled and a
token entry is resolved, the built-in server token validation handlers check its status, including
whether it has been revoked. The built-in revocation handler requires a stored token entry.

As a consequence:

- Revocation works for both reference tokens and self-contained tokens (e.g encrypted JWTs):
  reference tokens are **not** required, as long as token storage is not explicitly disabled.
- If token storage is disabled (using `options.DisableTokenStorage()`), the built-in revocation handler
  cannot revoke a token that has no token entry. Introspection can still validate a self-contained token
  using the information available to its validation handlers, but it cannot check the status of a token
  entry that does not exist.

> [!TIP]
> For more information about token storage, read [Token storage](token-storage.md).

## Client authentication <Badge type="danger" text="server" />

By default, callers must identify their registered application when using the introspection and
revocation endpoints:

- Confidential applications must authenticate using an enabled method (e.g. `client_secret_basic`,
  `client_secret_post` or `private_key_jwt`). In the built-in ASP.NET Core host, requests rejected with
  `invalid_client` return HTTP 401. Malformed authentication requests may instead be rejected with
  `invalid_request` (HTTP 400).
- Public applications can identify themselves using `client_id` without a client secret. The built-in
  client-type handler rejects a non-empty `client_secret` or client assertion supplied by a public
  application with `invalid_client`. A public client's identifier is not proof of that application's
  identity.

## Who can introspect or revoke a token? <Badge type="danger" text="server" />

OpenIddict uses two kinds of token metadata to determine which applications are allowed to introspect
or revoke a token:

- The **presenters**: the parties the token was issued to. If no presenters are set and a validated
  client identifier is available at sign-in, OpenIddict attaches that client identifier as the default
  presenter. This presenter metadata is used by the authorized-party check; it is not, by itself,
  cryptographic proof-of-possession binding.
- The **audiences** of an access token: the resource servers (APIs) the token was issued for. The
  built-in access-token generation handler derives these audiences from the principal's resources
  (see [Constraining tokens to specific parties](#constraining-tokens-to-specific-parties)).

Both endpoints apply the same authorized-party check. Whether a caller is allowed to introspect or
revoke a token depends on the token type and on whether the token carries a presenter, an audience,
or both:

Concretely:

- **Refresh tokens** that contain presenter metadata can be introspected or revoked only by a listed
  presenter. In normal client-identified issuance the client the token was issued to is the default
  presenter. If a refresh token has no presenter claim, the built-in authorized-party check does not
  impose this restriction.
- **Access tokens** that carry both presenter and audience metadata can be introspected or revoked by
  a listed presenter or a caller whose client identifier is a listed audience (e.g. a resource server
  the token was issued for). If either claim is absent, the built-in authorized-party check does not
  restrict callers on the basis of presenters or audiences. Requests must still pass the applicable
  client identification, authentication, endpoint-permission and token-validation checks. This can
  include public applications that identify themselves without a secret.

> [!NOTE]
> The presenter-less cases above follow from the source of the built-in authorized-party check. During
> normal client-identified issuance, an absent presenter claim (including after setting an empty
> presenter list) causes the default sign-in handler to attach the validated client identifier.
> Presenter-less tokens were not produced in the standard client-identified issuance configuration
> used to check this behavior.

> [!IMPORTANT]
> An access token with no audience — for example when the sign-in principal has no resources — is not
> restricted by the built-in presenter/audience check. An application allowed to use the revocation
> endpoint can therefore request revocation of such a token even if it is not the client the token was
> issued to. The same authorized-party rule applies to introspection. To restrict these requests to
> the token's presenters and audiences, ensure both sets of metadata are present and grant endpoint
> permissions only where needed.

When the built-in authorized-party check rejects the token, it uses `invalid_token`. This error is
normalized as described below: the resulting HTTP status and response body do not distinguish this
rejection from an unknown token. Other request errors, such as client authentication failures, can
still be returned explicitly.

## What the introspection endpoint returns <Badge type="danger" text="server" />

For a successful introspection of an active token by a permitted caller, the built-in endpoint returns
`active: true` and available token metadata (such as issuer, subject, client identifier, token usage,
token identifier, applicable dates and audiences). Not every metadata member is present for every token
type or configuration; for example, `token_type` is set to `Bearer` for access tokens without a
confirmation claim, and the access-token confirmation claim is returned when present:

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "active": true,
  "iss": "https://localhost:44395/",
  "sub": "f457e5a1-ffc1-403e-83f4-1b2e2f8d95a5",
  "client_id": "mvc",
  "jti": "a1b2c3d4-e5f6-47a8-b9c0-d1e2f3a4b5c6",
  "token_type": "Bearer",
  "token_usage": "access_token",
  "aud": "resource_server",
  "exp": 1750000000
}
```

For **access tokens**, the built-in application-claims handler can return `username`, `scope` and
eligible custom claims only to an identified, non-public application whose client identifier is a
listed audience of the access token. Private OpenIddict claims are excluded. Other permitted callers —
including the presenter if it is not also an audience — receive only the available metadata. This
handler does not return application-specific claims for refresh tokens, even to their presenter.

For an otherwise accepted introspection request, when the built-in handlers reject an unknown, expired
or revoked token, or a token the caller is not permitted to introspect, with `invalid_token`, OpenIddict
normalizes the error to HTTP 200 with `active: false`. Other errors, such as `invalid_client` and
`unauthorized_client`, are not normalized this way. RFC 7662 §2.2 requires `active: false` for properly
authorized calls about inactive, unknown or disallowed tokens and recommends returning no additional
inactive-token information:

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "active": false }
```

## What the revocation endpoint returns and revokes <Badge type="danger" text="server" />

In the standard ASP.NET Core integration, a successful revocation returns HTTP 200 with an empty JSON
object:

```http
HTTP/1.1 200 OK
Content-Type: application/json

{}
```

The built-in revocation handler requests revocation of the presented token's entry only. It does not
itself cascade to the paired refresh or access token or revoke the underlying authorization. For
example, revoking a refresh token does not by itself invalidate its paired access token. Other server
logic, token validation, authorization revocation or custom stores/handlers may affect related tokens
independently. RFC 7009 §2.1 recommends invalidating access tokens based on the same grant when revoking
a refresh token, if access-token revocation is supported, and permits revoking the associated refresh
token when revoking an access token.

> [!NOTE]
> By default, OpenIddict's direct validation feature does not check a token entry's status when
> processing API requests. A self-contained access token revoked at the authorization server may
> therefore continue to pass local validation until it expires, provided its other validation checks
> pass. To check revocation status on subsequent requests, configure the OpenIddict validation feature
> to use introspection, or enable token entry validation with `options.EnableTokenEntryValidation()`
> in `.AddValidation(...)` for APIs with direct access to the token store and a resolvable token
> identifier. This does not guarantee that every resource server has observed a revocation or that an
> already-started operation stops. See [Token storage](token-storage.md#enabling-token-entry-validation-at-the-api-level).

The built-in revocation response normalizes `invalid_token` to the same HTTP 200 response with `{}`,
including when the token is unknown or the authorized-party check rejects it. In these cases the
built-in revocation handler does not revoke the requested token. HTTP 200 alone therefore does not
establish that the requested token was revoked. Other errors are not normalized this way.

Some errors are still returned explicitly. With the built-in ASP.NET Core response handlers, examples
include:

- A request without a `token` parameter is rejected with an `invalid_request` error (HTTP 400).
- A token that passes generic token validation but has an unsupported type (e.g. an identity token
  recognized by the server) is rejected with `unsupported_token_type` (HTTP 400). The built-in revocation
  handler can also return that error when the token has no entry identifier or its revocation update fails.
- A caller that doesn't hold the revocation endpoint permission is rejected with an `unauthorized_client` error (HTTP 400).
- An `invalid_client` error is returned as HTTP 401; invalid request syntax can instead produce HTTP 400.

## Constraining tokens to specific parties <Badge type="danger" text="server" />

To restrict access-token introspection and revocation to its permitted presenters or audiences under
the built-in authorized-party check, ensure the token contains both presenter and audience metadata.
Refresh tokens use the presenter check described above.

- In normal client-identified issuance the validated client identifier is attached by default when the
  principal has no presenter claim. Explicitly provided presenters can change this binding.
- The built-in access-token generator derives audiences from resources attached to the sign-in
  principal. Register scopes with the intended resources and attach the resources corresponding to the
  granted scopes when issuing tokens. The scope manager's `ListResourcesAsync()` API returns an
  asynchronous sequence of the resources associated with the given scopes. For example, in an async
  sign-in action with an `IOpenIddictScopeManager` named `scopeManager` and an existing
  `ClaimsPrincipal` named `principal`:

```csharp
var resources = new List<string>();

await foreach (var resource in scopeManager.ListResourcesAsync(principal.GetScopes()))
{
    resources.Add(resource);
}

principal.SetResources(resources);
```

In addition:

- Only grant the `Permissions.Endpoints.Introspection` and `Permissions.Endpoints.Revocation` permissions
  to the applications that actually need them.
- Prefer confidential applications for callers of the introspection endpoint and grant endpoint
  permissions only as needed. The built-in application-claims handler does not disclose
  application-specific access-token claims to public applications. A public application allowed to use
  the revocation endpoint can nevertheless revoke an audience-less access token under the rule
  described above.
- Keep client identification and endpoint permissions enabled if relying on the built-in application
  checks. `options.AcceptAnonymousClients()` permits requests without a client identifier; in that case
  client-ID-dependent permission and authorized-party checks are skipped.
  `options.IgnoreEndpointPermissions()` disables endpoint-permission enforcement but does not itself
  disable the presenter/audience check. Degraded mode disables built-in application/store features and
  requires custom validation handlers for enabled introspection and revocation endpoints; the behavior
  described here is not a guide to configuring degraded mode.

## The `token_type_hint` parameter <Badge type="danger" text="server" />

Both endpoints accept the optional `token_type_hint` parameter. In the built-in ASP.NET Core Data
Protection token validator, the hint can prioritize the decryption attempt for the indicated supported
token type; if that attempt does not identify a token, the validator tries the other applicable types.
The actual token type is still validated by the endpoint.

Consequently a wrong or omitted hint does not, by itself, exclude an otherwise valid Data
Protection-format access or refresh token from the built-in lookup. This describes the Data Protection
validation path, not a guarantee about all token formats or custom handlers.
