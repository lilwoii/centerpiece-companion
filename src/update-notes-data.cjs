// Ship a matching entry with every release. Text is bundled with the app, never downloaded as HTML.
module.exports = Object.freeze({
  "0.3.0-preview.62": Object.freeze(["Added a keyboard shortcut check for the Finalmouse waiting box and clarified plugin strip and restore controls."]),
  "0.3.0-preview.61": Object.freeze(["Fixed settings recovery when plugins are stuck on the keyboard."]),
  "0.3.0-preview.60": Object.freeze(["Fixed bugs affecting saved settings and keyboard startup recovery."]),
  "0.3.0-preview.59": Object.freeze(["Fixed bugs affecting keyboard setup and display slot recovery."]),
  "0.3.0-preview.58": Object.freeze(["Fixed various bugs and improved reliability."]),
  "0.3.0-preview.57": Object.freeze(["Fixed various bugs and improved keyboard setup and connection reliability."]),
  "0.3.0-preview.56": Object.freeze(["Added MusicBee playback plugins and widgets with artwork and live track progress.","MusicBee supports previous/next arrows, Right Shift play/pause, custom icons, and automatic connection setup when added to the keyboard. Restart MusicBee after first-time setup.","Improved MusicBee artwork refresh and added a direct icon picker with image-size guidance."]),
  "0.3.0-preview.55": Object.freeze(["Fixed bugs and improved reliability."]),
  "0.3.0-preview.54": Object.freeze([
    "A cleaner Keyboard editor puts your editable keyboard at the top, with group selection, clearer actuation and rapid-trigger controls, presets and exact depth settings.",
    "Added a live green key-travel meter with measured depth and rapid-trigger thresholds. Show or hide saved actuation values above the keyboard. Live travel uses the keyboard's available sensor feed.",
    "Faster key selection and lighter app updates reduce editor lag. The keyboard preview now shows your actual plugins, widgets and live Caps Lock/L1 highlights, with sharper built-in plugin logos.",
    "Added an optional, reversible standard-Esc fix for Ctrl + Shift + Esc when the keyboard's combined Esc/backtick binding prevents Task Manager from opening.",
    "Feature requests now has a compact message composer that stays accessible while you browse, clearer colored actions, and Profile controls expanded by default with an option to collapse.",
    "Window controls and the draggable header stay accessible while scrolling. Existing community sign-ins, messages and saved settings are preserved.",
    "Improved display-sleep activity detection for fullscreen games, using keyboard activity and a Windows idle check before sleeping.",
    "Fixed USB connection cleanup, interrupted-request handling and settings rollback safeguards to improve recovery and prevent the editor remaining stuck busy."
  ]),
  "0.3.0-preview.53": Object.freeze(["Fixed bugs and improved reliability."]),
  "0.3.0-preview.52": Object.freeze(["Fixed bugs that could cause display interruptions and prevent reconnection."]),
  "0.3.0-preview.51": Object.freeze(["Fixed multiple bugs."]),
  "0.3.0-preview.50": Object.freeze(["Fixed multiple bugs."]),
  "0.3.0-preview.49": Object.freeze(["Fixed multiple bugs."]),
  "0.3.0-preview.48": Object.freeze(["Fixed multiple bugs."]),
  "0.3.0-preview.47": Object.freeze(["Fixed various bugs and issues."]),
  "0.3.0-preview.46": Object.freeze([
    "Start with Windows now repairs missing or outdated startup registrations when the saved preference is enabled, while respecting entries disabled in Windows. Failed changes no longer overwrite the saved preference.",
    "Temporary shortcut-check read failures now retry before rebuilding an otherwise healthy keyboard connection, reducing unnecessary display reloads. Real disconnections and persistent failures still recover automatically.",
    "Check setup reports now include Windows startup state, recovery events and display-transfer timing to help diagnose intermittent connection problems."
]),
  "0.3.0-preview.45": Object.freeze([
    "Attach images and videos to feature requests by choosing files or dragging them into the form. Attachments are public and automatically expire after 10 days; authors and the owner can remove them sooner.",
    "Removed an unwanted black circle from preset skins. Fixed koi steering that could tilt a fish edge-on or move it behind the pond; artwork, fish sizes and intended swimming reactions are preserved.",
    "Corrected library skin packages now take priority over older cached builds of the same unchanged scene."
]),
  "0.3.0-preview.44": Object.freeze([
    "Display sleep now uses a Companion inactivity timer alongside the firmware setting, pausing live overlay updates while asleep and waking on keyboard input.",
    "Reduced background media usage with one shared Windows media helper, slower idle polling and bounded refreshes after music controls. Playback timers continue advancing locally.",
    "Added Export configuration and Import configuration in Connections, with bright green and orange buttons. Save plugins, widgets, custom images, colors, indicators, language and sleep preferences outside the app.",
    "Configuration imports are validated and current settings are backed up before replacement. Keyboard firmware mappings, installed skins, Studio projects, app profiles and sign-ins are not included.",
    "Keyboard setup reports now include sleep timer, idle time and sleep state to help diagnose display-sleep problems."
]),
  "0.3.0-preview.43": Object.freeze([
    "Move the Caps Lock indicator to any key, including Space, with adjustable size, position, color and transparency. Typing and Caps Lock behavior stay unchanged.",
    "Improved Spotify recovery: ignore closed or unreadable sessions and reconnect the Windows media service after errors.",
    "Skin Studio starts with a blank custom scene, clearer creation guidance and optional ready-made scenes. Improved rendering, key reactions and build cancellation.",
    "Added 10 unique animated reactive scenes, including Living Koi Sanctuary: larger fish, fast nearby-key escape and held-key investigation.",
    "All 58 library scenes include ready-to-use keyboard builds. Unchanged library skins need no Unreal compile; edited native skins use Unreal Engine 4.27 with guided setup.",
    "Use up to four widgets with simple position controls, 50/50 or 60/40 splits and thin dividers. Improved compact watchlists, artwork, progress and source-status messages.",
    "Optional Free placement lets you drag and resize each widget anywhere, including under Space. Exact sizing and 50–300% content zoom improve readability; placements save after dragging.",
    "Extra widgets keep their positions while L1 + / cycles the main widget. Original placement stays the default.",
    "Added an optional fifth plugin beside Left Arrow with seamless navigation, plus a static single-tile carousel view.",
    "Edit per-key colors, appearance, actuation and rapid trigger. Select WASD, arrows, modifiers or custom groups; response changes include backups and readback verification.",
    "L1 + Right Alt hides/restores legends and original XPANEL artwork with a customizable red highlight. Highlight Spotify or YouTube Music for Left/Right track skip and Right Shift play/pause; press L1 once to exit.",
    "Added explicit US/UK # and backslash binding choices, reversible changes and customizable green music highlights. Fixed overlapping shifted legends and editor keys appearing in a corner after changing layers."
]),
  "0.3.0-preview.42": Object.freeze([
    "Skin Studio now starts with a blank custom scene, with clearer creation guidance and optional ready-made scenes.",
    "Added 10 distinct animated reactive scenes, including Living Koi Sanctuary, with larger koi, fast nearby-key escape reactions and held-key investigation.",
    "Included ready-to-use keyboard builds for all 58 library scenes, avoiding an Unreal compile when applying an unchanged library skin.",
    "Improved native scene rendering, interaction translation and build cancellation. Edited native skins still use Unreal Engine 4.27 and the guided dependency setup."
]),
  "0.3.0-preview.41": Object.freeze([
    "Added optional Free placement for up to four widgets. Drag any widget anywhere on the keyboard display, including the spacebar area.",
    "Resize each widget independently with its corner handle or exact position and size controls. Moving extra widgets keeps the main widget in place.",
    "Added separate content zoom from 50% to 300%, making watchlist prices, text and artwork easier to read.",
    "Placement saves when dragging ends. Original layout remains the default, and L1 + / continues cycling only the main widget."
]),
  "0.3.0-preview.40": Object.freeze([
    "Added up to four screen widgets with simple position buttons. Place any extra beside the main widget or below it; occupied positions swap without replacing your widgets.",
    "Choose a 50/50 or 60/40 main-area split, even with just one extra widget. Extra widgets retain their positions while L1 + / changes the main widget.",
    "Cleaner additional widgets with thin dividers, larger market quote cards, colored logos, playback artwork and progress, and clearer waiting-for-source messages.",
    "Added an optional fifth plugin beside Left Arrow, included in Up/Down navigation, plus a static single-tile carousel view.",
    "Edit per-key colors and appearance, actuation and rapid trigger. Select WASD, arrows, modifiers or your own group; response changes use current-profile checks, backups and readback verification.",
    "Press L1 once to exit plugin highlighting and return the music-control keys to normal. Fixed overlapping custom key legends on shifted bindings.",
    "Removed the unfinished DKS draft controls. No firmware changes are included."
]),
  "0.3.0-preview.39": Object.freeze([
    "L1 + Right Alt hides and restores keyboard legends with your original XPANEL artwork. The shortcut uses a bright red highlight with a customizable color and preserves conflicting custom assignments.",
    "When Spotify or YouTube Music is highlighted, Left and Right skip tracks and Right Shift plays or pauses. Music-control highlights default to Spotify green and can be customized.",
    "Added clearly labeled US/UK hash (#) and backslash binding choices, with accurate modifier labels and reversible key changes.",
    "Fixed keyboard keys appearing in a corner when changing editor layers. Legend toggles now update one display frame instead of rebuilding all navigation frames.",
    "Added a DKS customization draft editor. DKS remains disabled: drafts do not alter firmware or activate travel-based inputs."
]),
  "0.3.0-preview.38": Object.freeze([
    "Fixed Companion staying disconnected after keyboard settings were restored. Startup now backs up and reinstalls its shortcuts automatically when the current keyboard configuration passes verification.",
    "Owner @mentions on feature requests now notify the request author with a yellow unread badge and a Notifications inbox. Sign in with Discord to receive mentions.",
    "Separate green Plugins, amber Caps Lock and purple Widget transparency switches sit above the keyboard preview. Each starts off and saves immediately; switching off restores your saved appearance.",
    "Transparent Caps Lock stays invisible while off and lights the full key with your saved color while on. Plugin text, icons and navigation highlights stay visible over your skin.",
    "Adjust strip, plugin background, widget and Caps Lock fill opacity. Display sleep controls remain on the right of the preview toolbar.",
    "Record a key combination in Keyboard editor, then save it to your selected key. Added US and UK # presets, numpad bindings and Right Windows. Character output follows your Windows keyboard layout."
  ]),
  "0.3.0-preview.37": Object.freeze([
    "Separate green Plugins, amber Caps Lock and purple Widget transparency switches sit above the keyboard preview. Each starts off and saves immediately; switching off restores your saved appearance.",
    "Transparent Caps Lock stays invisible while off and lights the full key with your saved color while on. Plugin text, icons and navigation highlights stay visible over your skin.",
    "Adjust strip, plugin background, widget and Caps Lock fill opacity. Display sleep controls remain on the right of the preview toolbar.",
    "Record a key combination in Keyboard editor, then save it to your selected key. Added US and UK # presets, numpad bindings and Right Windows. Character output follows your Windows keyboard layout."
  ]),
  "0.3.0-preview.36": Object.freeze([
    "Keyboard language choices are now US QWERTY, UK QWERTY, Korean 2-set, Japanese Romaji and Kana, Russian, Chinese Pinyin and German QWERTZ. Saved layouts reapply on reconnect with Shift/Caps Lock labels. Default restores your own XPANEL lettering and media icons.",
    "Added FPS, RAM, VRAM and network plugin readings and monitoring widgets. Market watchlist supports up to four symbols, matching brand colors and prices refreshed every 60 seconds.",
    "Star favorites directly inside the widget menu. L1 + / cycles your favorites, or all widgets when none are starred.",
    "Display sleep offers supported timers, a Never option while Companion runs, and Test sleep. A key press wakes the display.",
    "Screenshot and Print key actions apply immediately with Undo. Choose a screenshot folder and resize or position custom key icons.",
    "Replace functional plugin logos with custom images or 302 picture presets. Convert images and choose larger icons or full-tile artwork without changing the plugin action.",
    "Improved overlay initialization checks, update installation in protected folders, writable download-cache fallback and preservation of saved settings.",
    "Update checks now explain when a release download has been withdrawn or is temporarily unavailable instead of incorrectly blaming your internet connection."
  ]),
  "0.3.0-preview.35": Object.freeze([
    "Fixed updates getting stuck on a misleading app-cannot-close error when Companion is installed in a protected folder. Setup now requests Windows permission before replacing files.",
    "Update downloads automatically use a writable account cache if the preferred folder becomes unavailable. Your preferred location and saved settings are preserved.",
    "Improved installer error messages and retry handling, and preserved the selected update-download folder during upgrades."
]),
  "0.3.0-preview.34": Object.freeze([
    "Updated the bundled image-processing library to its latest security patch.",
    "Screenshot and Print key actions apply immediately, with Undo, larger adjustable icons and a selectable screenshot folder.",
    "Customize functional plugin icons with your own images or 302 picture presets, including large-icon and full-tile display options.",
    "Star widgets directly inside the Display menu. L1 + / cycles your favorites, or every widget when none are starred.",
    "Added FPS, RAM, VRAM and network plugin readings, plus monitoring widgets and a market watchlist for up to four symbols refreshed every 60 seconds.",
    "Added supported display sleep timers and a Never option while Companion runs, with a Test sleep button.",
    "Expanded physical keyboard legends for Windows layouts, including Shift/Caps Lock states and cached frames for faster switching.",
    "Improved overlay-preview validation to avoid rejecting compatible display previews during setup.",
    "Language legends remain in testing: UK English and Korean passed physical checks; XPANEL media-icon styling and wider physical language verification still need polish."
]),
  "0.3.0-preview.33": Object.freeze([
    "Saved display settings are backed up on launch and before changes, including plugins, widgets, colors and indicators.",
    "Unreadable or unsupported settings are preserved instead of being replaced with defaults. Automatic setup pauses with a clear error.",
    "Settings changed by another app cannot be overwritten by a stale Companion instance.",
    "Includes YouTube Music Desktop/Web plugin controls, live artwork and progress, faster track changes, automatic action saving and the simplified playback setup guide."
]),
  "0.3.0-preview.32": Object.freeze([
    "Added YouTube Music plugin actions and a live artwork/playback widget, with separate Desktop and Web choices for each position.",
    "Music action changes now save automatically. Faster song and artwork refreshes keep the keyboard display in step with track changes.",
    "The YouTube Music widget remembers the last played song when the player is unavailable, with a clear idle fallback.",
    "Added live playback progress for regular YouTube, plus clearer desktop startup instructions without pairing or browser extensions.",
    "Fixed creator-tool setup error handling when a Windows subprocess returns a numeric error code."
]),
  '0.3.0-preview.31': Object.freeze([
    'Weather tiles and widgets now cross-check rain, showers and snowfall against the provider’s condition code, including mixed precipitation and freezing rain.',
    'A separate “Storms <3h” label shows upcoming thunderstorm forecasts without presenting them as current lightning.',
    'Older or invalid future weather readings no longer replace newer data. Offline and stale readings remain clearly identified.'
  ]),
  '0.3.0-preview.30': Object.freeze([
    'Faster plugin strip On/Off: visibility changes reuse cached graphics instead of rebuilding every navigation and indicator frame. Widgets remain available.',
    'Fixed a keyboard-monitor failure that could stop L1 highlights without notifying automatic recovery. Companion now detects a stopped monitor and reconnects.',
    'Expanded support reports with connection status and recent shortcut-check history, without recording typed keys. Find Check setup under Connections → Keyboard setup help.'
  ]),
  '0.3.0-preview.29': Object.freeze([
    'Added L1 + Esc recovery for Finalmouse’s waiting screen. Press it once while the message is visible; pressing it again reopens that screen. Existing custom Esc assignments are preserved.',
    'Automatic setup restores Companion’s L1 + P shortcut when it has been cleared or reassigned, and repairs stock Plugin Engine arrow actions.',
    'Choose a custom plugin shortcut by clicking the key box, pressing a key, and saving. The strip hint follows your selection; occupied XPANEL keys and overlay shortcuts are protected.',
    'Plugin strip visibility now has a separate display-connection status. Pending optional shortcut changes no longer block display startup.'
  ]),
  '0.3.0-preview.28': Object.freeze([
    'Fixed stock L1 arrow actions opening Finalmouse’s “Waiting for Plugin Engine connection” screen. Setup automatically repairs those stock bindings and preserves custom mappings.',
    'L1 + P still opens Companion plugin navigation, and L1 + / still switches widgets.',
    'Missing plugin highlights now take priority over animated display refreshes. Navigation stops if the keyboard display becomes unavailable.',
    'Original arrow mappings are backed up locally and restored with Companion’s keyboard restoration.'
  ]),
  '0.3.0-preview.27': Object.freeze([
    'Live seconds now preserve your regional 12/24-hour time format.',
    'Weather animation is clearer across plugin tiles and the screen widget, with an option to turn it off.',
    'Weather refresh and detail reporting were improved, including source time, feels-like temperature, humidity and wind.',
    'Fixed a live widget preview that could jump or remain stuck while settings changed.',
    'Improved automatic keyboard/display recovery for the “Waiting for Plugin Engine connection” state, while preserving L1 + P and L1 + /.'
  ]),
  '0.3.0-preview.26': Object.freeze([
    'Temporarily disabled keyboard language feature to prevent unwanted bars over XPANEL key labels.',
    'An orange Update available button now announces new releases, with automatic checks every five minutes and when returning to the app.',
    'Fixed a status message that could stay on “Working…” after an action completed.',
    'A visible Unreal editor shortcut brings advanced editing into the desktop Companion window.',
    'Create an editable Unreal project from your design, then build saved Blueprint and material edits for the keyboard.',
    'Animate photo subjects locally, edit their motion paths, and combine them with key-press reactions.',
    'Clearer creation guidance, color-coded controls and a toolbar that stays visible while editing.',
    'Improved saved-project selection, cancellable builds and packaged photo-processing dependencies.',
    'After updates, missing Microsoft creator tools are set up automatically when Unreal 4.27 is installed.'
  ]),
  '0.3.0-preview.25': Object.freeze([
    'An orange Update available button now announces new releases, with automatic checks every five minutes and when returning to the app.',
    'Fixed a status message that could stay on “Working…” after an action completed.',
    'A visible Unreal editor shortcut brings advanced editing into the desktop Companion window.',
    'Create an editable Unreal project from your design, then build saved Blueprint and material edits for the keyboard.',
    'Animate photo subjects locally, edit their motion paths, and combine them with key-press reactions.',
    'Clearer creation guidance, color-coded controls and a toolbar that stays visible while editing.',
    'Improved saved-project selection, cancellable builds and packaged photo-processing dependencies.',
    'After updates, missing Microsoft creator tools are set up automatically when Unreal 4.27 is installed.'
  ]),
  '0.3.0-preview.24': Object.freeze([
    'Fixed a status message that could stay on “Working…” after an action completed.',
    'A visible Unreal editor shortcut brings advanced editing into the desktop Companion window.',
    'Create an editable Unreal project from your design, then build saved Blueprint and material edits for the keyboard.',
    'Animate photo subjects locally, edit their motion paths, and combine them with key-press reactions.',
    'Clearer creation guidance, color-coded controls and a toolbar that stays visible while editing.',
    'Improved saved-project selection, cancellable builds and packaged photo-processing dependencies.',
    'After updates, missing Microsoft creator tools are set up automatically when Unreal 4.27 is installed.'
  ]),
  '0.3.0-preview.23': Object.freeze([
    'A visible Unreal editor shortcut brings advanced editing into the desktop Companion window.',
    'Create an editable Unreal project from your design, then build saved Blueprint and material edits for the keyboard.',
    'Animate photo subjects locally, edit their motion paths, and combine them with key-press reactions.',
    'Clearer creation guidance, color-coded controls and a toolbar that stays visible while editing.',
    'Improved saved-project selection, cancellable builds and packaged photo-processing dependencies.',
    'After updates, missing Microsoft creator tools are set up automatically when Unreal 4.27 is installed.'
  ]),
  '0.3.0-preview.22': Object.freeze([
    'Skin Studio: create, edit and save layered skins with key-press reactions and live previews.',
    'Build supported scenes for your keyboard with Unreal Engine 4.27. Unfinished collection scenes are labeled Test skin.',
    'Customize plugin decorations, strip colors, hint text and Caps Lock indicators.',
    'Expanded widgets include calendar, custom text styling, emojis and animated weather.',
    'Keyboard testing preserves protected skins and offers verified restoration copies for supported occupied slots.',
    'Smoother native particles, games and combined effects, plus safer skin imports and complete packaged dependencies.'
  ]),
  '0.3.0-preview.21': Object.freeze([
    'First launch automatically sets up a connected, unconfigured Centerpiece keyboard.',
    'Setup uses free display slots and leaves existing XPANEL overlays untouched.',
    'Full display storage now explains exactly how many empty slots are needed.',
    'Setup errors show the latest blocker, and pending settings open a review before saving.',
    'An orange Update available indicator makes new releases easier to spot.'
  ]),
  '0.3.0-preview.20': Object.freeze([
    'First launch automatically sets up a connected, unconfigured Centerpiece keyboard.',
    'Setup now uses free display slots and leaves your existing XPANEL overlays untouched.',
    'Setup errors now show the latest blocker instead of an older pending-settings warning.',
    'An orange Update available indicator makes new releases easier to spot.',
    'Pending settings are detected automatically, with one confirmation before saving the current configuration.'
  ]),
  '0.3.0-preview.19': Object.freeze([
    'Setup recovery preserves your current keyboard settings and creates a backup on this PC.',
    'Clearer setup errors explain what the keyboard reported and what to do next.',
    'See what changed after each update. Close this box to hide it until the next version.'
  ])
});
