// Single source of truth for the app version shown in the UI.
//
// Follows a year-based SemVer format: YEAR.MINOR.PATCH, optionally with a
// prerelease tag after a hyphen (e.g. "-rc.1", "-beta.2"). A build with
// NO prerelease tag IS the SemVer way of signalling "stable" — that's
// why this is "2027.1.15", not "2027.1.15-Stable". Appending a literal
// "-Stable" suffix would actually mark it as a *prerelease* channel
// named "Stable" under SemVer's own precedence rules, which is the
// opposite of what it's meant to communicate.
//
// Bump this on every release:
//   PATCH (2027.1.15 -> 2027.1.16): bug fixes, no behavior change for users
//   MINOR (2027.1.15 -> 2027.2.0): new features, backward compatible
//   YEAR (2027.1.15 -> 2028.1.0): a new year or breaking changes
// Prerelease builds in between: 2027.2.0-rc.1, 2027.2.0-beta.1, etc.
export const APP_VERSION = "2027.1.15";
