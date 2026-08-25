// Single source of truth for the app version shown in the UI.
//
// Follows SemVer (semver.org): MAJOR.MINOR.PATCH, optionally with a
// prerelease tag after a hyphen (e.g. "-rc.1", "-beta.2"). A build with
// NO prerelease tag IS the SemVer way of signalling "stable" — that's
// why this is "1.1.5", not "1.1.5-Stable". Appending a literal
// "-Stable" suffix would actually mark it as a *prerelease* channel
// named "Stable" under SemVer's own precedence rules, which is the
// opposite of what it's meant to communicate.
//
// Bump this on every release:
//   PATCH (1.1.5 -> 1.1.6): bug fixes, no behavior change for users
//   MINOR (1.1.5 -> 1.2.0): new features, backward compatible
//   MAJOR (1.1.5 -> 2.0.0): breaking changes to data, auth, or API shape
// Prerelease builds in between: 1.2.0-rc.1, 1.2.0-beta.1, etc.
export const APP_VERSION = "1.1.15";
