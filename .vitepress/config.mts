import { defineConfig } from "vitepress";
import { transformerNotationMap } from "@shikijs/transformers";

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: "OpenIddict",
  description: "Documentation for the OpenIddict project",
  cleanUrls: true,
  markdown: {
    codeTransformers: [
      transformerNotationMap({
        classMap: { add: "diff add", remove: "diff remove" },
        classActivePre: "has-diff",
        matchAlgorithm: "v3",
      }),
    ]
  },
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    nav: [
      { text: "Home", link: "/" },
      {
        text: "Introduction",
        link: "/introduction",
        activeMatch: "^/introduction"
      },
      {
        text: "Guides",
        link: "/guides/",
        activeMatch: "^/guides/"
      },
      {
        text: "Configuration",
        link: "/configuration/",
        activeMatch: "^/configuration/"
      },
      {
        text: "Integrations",
        link: "/integrations/",
        activeMatch: "^/integrations/"
      },
      { text: "Website", link: "https://openiddict.com/" },
      { text: "Samples", link: "https://github.com/openiddict/openiddict-samples" },
      { text: "Support", link: "https://openiddict.com/support" }
    ],

    sidebar: {
      "/introduction": {
        items: [
          {
            text: "External resources",
            items: [
              { text: "OAuth 2.0 specification", link: "https://datatracker.ietf.org/doc/html/rfc6749" },
              { text: "OpenID Connect specification", link: "https://openid.net/specs/openid-connect-core-1_0.html" }
            ]
          }
        ]
      },
      "/guides/": {
        items: [
          {
            text: "Getting started",
            link: "/guides/getting-started/",
            items: [
              { text: "Creating your own server instance", link: "/guides/getting-started/creating-your-own-server-instance" },
              { text: "Implementing token validation in your APIs", link: "/guides/getting-started/implementing-token-validation-in-your-apis" },
              { text: "Integrating with a remote server instance", link: "/guides/getting-started/integrating-with-a-remote-server-instance" }
            ]
          },
          {
            text: "Choosing the right flow",
            link: "/guides/choosing-the-right-flow"
          },
          {
            text: "Migration guides",
            items: [
              { text: "Migration from 2.0 to 3.0", link: "/guides/migration/20-to-30" },
              { text: "Migration from 3.0 to 4.0", link: "/guides/migration/30-to-40" },
              { text: "Migration from 4.0 to 5.0", link: "/guides/migration/40-to-50" },
              { text: "Migration from 5.0 to 6.0", link: "/guides/migration/50-to-60" },
              { text: "Migration from 6.0 to 7.0", link: "/guides/migration/60-to-70" }
            ]
          },
          {
            text: "Contributing a new Web provider",
            link: "/guides/contributing-a-new-web-provider"
          },
          {
            text: "Using Microsoft dev tunnels",
            link: "/guides/using-microsoft-dev-tunnels"
          },
          {
            text: "External resources",
            items: [
              { text: "OAuth 2.0 specification", link: "https://datatracker.ietf.org/doc/html/rfc6749" },
              { text: "OpenID Connect specification", link: "https://openid.net/specs/openid-connect-core-1_0.html" }
            ]
          }
        ]
      },
      "/configuration/": {
        items: [
          { text: "Application permissions", link: "/configuration/application-permissions" },
          { text: "Assertion-based client authentication", link: "/configuration/assertion-based-client-authentication" },
          { text: "Authorization storage", link: "/configuration/authorization-storage" },
          { text: "Claim destinations", link: "/configuration/claim-destinations" },
          { text: "Encryption and signing credentials", link: "/configuration/encryption-and-signing-credentials" },
          { text: "Introspection and revocation", link: "/configuration/introspection-and-revocation" },
          { text: "Mutual TLS authentication", link: "/configuration/mutual-tls-authentication" },
          { text: "Proof Key for Code Exchange", link: "/configuration/proof-key-for-code-exchange" },
          { text: "Pushed Authorization Requests", link: "/configuration/pushed-authorization-requests" },
          { text: "Token formats", link: "/configuration/token-formats" },
          { text: "Token storage", link: "/configuration/token-storage" },
          {
            text: "External resources",
            items: [
              { text: "OAuth 2.0 specification", link: "https://datatracker.ietf.org/doc/html/rfc6749" },
              { text: "OpenID Connect specification", link: "https://openid.net/specs/openid-connect-core-1_0.html" }
            ]
          }
        ]
      },
      "/integrations/": {
        items: [
          {
            text: "Web hosts",
            items: [
              { text: "ASP.NET Core", link: "/integrations/aspnet-core" }
            ]
          },
          {
            text: "Token formats",
            items: [
              { text: "ASP.NET Core Data Protection", link: "/integrations/aspnet-core-data-protection" }
            ]
          },
          {
            text: "Object-relational mappers and databases",
            items: [
              { text: "Entity Framework", link: "/integrations/entity-framework" },
              { text: "Entity Framework Core", link: "/integrations/entity-framework-core" },
              { text: "MongoDB", link: "/integrations/mongodb" }
            ]
          },
          { text: "Quartz.NET", link: "/integrations/quartz" },
          { text: "Operating systems", link: "/integrations/operating-systems" },
          { text: "System.Net.Http", link: "/integrations/system-net-http" },
          { text: "Web providers", link: "/integrations/web-providers" },
          {
            text: "External resources",
            items: [
              { text: "OAuth 2.0 specification", link: "https://datatracker.ietf.org/doc/html/rfc6749" },
              { text: "OpenID Connect specification", link: "https://openid.net/specs/openid-connect-core-1_0.html" }
            ]
          }
        ]
      }
    },

    socialLinks: [
      { icon: "github", link: "https://github.com/openiddict/openiddict-core" },
      { icon: "twitter", link: "https://x.com/openiddict" }
    ],

    outline: [2, 4],
    externalLinkIcon: true,
    logo: "/logo.png",

    editLink: {
      pattern: "https://github.com/openiddict/openiddict-documentation/edit/dev/:path",
      text: "Edit this page on GitHub"
    },

    docFooter: {
      prev: false,
      next: false,
    },

    search: {
      provider: "local"
    },

    footer: {
      message: "Proudly powered by VitePress."
    }
  }
})
