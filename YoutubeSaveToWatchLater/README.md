# YouTube Save to Watch Later Userscript

## Overview

This userscript adds a hover button to YouTube video cards. The button saves the selected video to the signed-in user's **Watch Later** playlist and gives immediate visual and toast feedback.

## Solution

### Video card integration

- Detects cards using YouTube's lockup and rich/grid/video renderer selectors.
- Extracts the video ID from each card's `/watch?v=` or `/shorts/` link.
- Places the custom button over the thumbnail.
- Supports YouTube's dynamically replaced card DOM and SPA navigation.
- Updates existing buttons when YouTube reuses a card for another video.

### Watch Later request

The button sends a YouTube InnerTube `browse/edit_playlist` request with:

- `playlistId: "WL"`
- `ACTION_ADD_VIDEO`
- The video's ID
- YouTube's visitor and API context
- Existing browser cookies and an SAPISID authorization header

The script does not store credentials. Authentication is derived from the active YouTube browser session.

### Feedback

- A bottom-center toast reports success, failure, or unexpected responses.
- Toasts use a translucent charcoal background, white text, subtle border, and backdrop blur.
- A successful save changes the button icon to a checkmark and applies a blue state.
- An error applies a red state and includes YouTube's returned message where possible.
- Clicking a button already marked saved shows an "already in Watch Later" message.
- While a save is in progress, a compact neutral progress bar appears at the top-left above the thumbnail.

### Login detection

Login detection runs:

- At script/page startup
- After `window.load`
- Immediately before a Watch Later request

It combines YouTube configuration, InnerTube context, account UI, sign-in links, and SAPISID cookie presence. The actual response from YouTube remains the final authentication check.

### Performance and DOM handling

- Uses a `MutationObserver` for YouTube's dynamic SPA rendering.
- Debounces added-node work with `requestAnimationFrame`.
- Processes only added nodes or cards near those nodes instead of scanning the entire document for every mutation.
- Avoids duplicate buttons by checking existing button instances.
- Uses thumbnail-relative positioning instead of card-level positioning.
- Prevents stale asynchronous responses from changing a card that has since been reused.

## Technologies Used

- JavaScript ES2020+ features
- Tampermonkey/Greasemonkey userscript metadata
- YouTube InnerTube API
- Browser `fetch`
- Web Crypto API for SAPISIDHASH generation
- DOM and SVG APIs
- `MutationObserver`
- `requestAnimationFrame`
- CSS custom styles and fixed toast UI

## Considerations

### YouTube DOM stability

YouTube may rename CSS classes, renderer elements, or card structure. The script uses multiple known renderer and thumbnail selectors, but selectors may require updates if YouTube changes its markup significantly.

### Authentication

The script depends on an active signed-in YouTube session and valid browser cookies. Private browsing, cookie restrictions, account logout, or expiring credentials can cause `STATUS_FAILED` responses.

### API stability

The request uses undocumented InnerTube endpoints and context values. YouTube may change API parameters, response structures, or required headers without notice.

### CSP and DOM safety

The script creates DOM and SVG nodes directly rather than assigning untrusted `innerHTML`, avoiding a CSP sink mismatch. Toast and button text comes from YouTube response fields or fixed strings.

### Multiple YouTube layouts

YouTube uses several card layouts, including rich grids, search results, shelves, and lockup view models. Thumbnail-relative positioning is used to accommodate these layouts, but layout-specific overlap may still occur.

### Status handling

`STATUS_SUCCEEDED` is the only status treated as a confirmed save. `STATUS_FAILED`, HTTP errors, API errors, and unknown statuses show failure or warning feedback and do not display a success checkmark.

### SPA navigation

YouTube is a single-page application. The script observes DOM changes and SPA navigation surfaces rather than relying on one initial page load.

## Verification

Run JavaScript syntax validation with:

```bash
node --check Youtube_Save_To_Watch_Later.user.js
```
