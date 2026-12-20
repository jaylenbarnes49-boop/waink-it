# WAINK IT --- Product Specification

**Document:** `SPEC.md`\
**Version:** 1.0\
**Status:** Proposed build specification\
**Product type:** Mobile camera utility / vehicle and point-of-interest
scanner\
**Reference:** The fictional WAiNK / "WAINK IT" phone app shown in
*Grand Theft Auto VI*

------------------------------------------------------------------------

## 1. Product Overview

WAINK IT is a mobile app inspired by the in-game scanner from *Grand
Theft Auto VI*. The user points their phone camera at a vehicle or an
interesting object, scans it, and receives a compact, game-style
information card.

The app should capture the fantasy and presentation of the GTA VI
feature: a fast camera-based scan, a recognizable targeting frame, a
short scan animation, and a polished result card. It should feel like a
believable piece of software from the world of GTA---not like a generic
vehicle database.

This is an **unofficial fan-made companion concept**. It is not
affiliated with, endorsed by, or connected to Rockstar Games or Take-Two
Interactive. It must not use Rockstar logos, GTA VI screenshots,
proprietary UI assets, or other copyrighted game assets unless
separately licensed. The app should use original branding and original
interface assets while taking inspiration from the interaction pattern.

### 1.1 Product goals

1.  Make scanning a vehicle feel quick, satisfying, and useful.
2.  Identify a vehicle's likely make, model, and model year from a
    camera image where possible.
3.  Present vehicle facts in a compact, diegetic scanner interface.
4.  Let users save scans into a personal collection.
5.  Support scanning points of interest as a secondary experience.
6.  Be transparent about uncertainty and never pretend the camera can
    detect hidden vehicle security equipment.
7.  Work as a polished mobile-first app, with a clear path to an
    installable iOS and Android release.

### 1.2 Non-goals

-   Unlocking, bypassing, or testing vehicle locks, alarms,
    immobilizers, or trackers.
-   Detecting whether a real vehicle is stolen or identifying its owner.
-   Reading license plates or identifying people.
-   Providing a real vehicle valuation, insurance quote, or guaranteed
    resale price.
-   Recreating the complete GTA VI phone or any other in-game app.
-   Requiring a user account, cloud backend, or subscription for the
    initial release.

------------------------------------------------------------------------

## 2. Core Experience

### 2.1 Primary flow

1.  User opens WAINK IT.
2.  The app opens to its scanner home screen.
3.  User chooses **Vehicle** or **Point of Interest** mode.
4.  The app requests camera permission if it has not already been
    granted.
5.  User aims the camera at a subject.
6.  A targeting frame indicates that a subject is in view.
7.  User taps and holds the **WAINK IT** scan control, or uses a clearly
    discoverable tap-to-scan alternative.
8.  The app runs a short scan animation and processes the image.
9.  A result card appears with recognized information, confidence, and
    any unavailable fields clearly marked.
10. User can save the scan, scan again, or return to the viewfinder.

The camera preview should remain responsive. Scanning should never
require the user to take a photograph manually.

### 2.2 Interaction principles

-   The viewfinder is the main screen, not a secondary feature buried in
    navigation.
-   Keep the number of taps between opening the app and scanning as low
    as possible.
-   Use a deliberate press-and-hold interaction for the signature scan
    action.
-   Give immediate visual and haptic feedback when scanning starts and
    completes.
-   Keep result cards compact and readable over the camera preview.
-   Never display fabricated information as verified fact.
-   Provide a useful result even when the model cannot confidently
    identify the subject.

------------------------------------------------------------------------

## 3. Feature Requirements

### 3.1 Vehicle Scanner --- P0

The vehicle scanner is the primary feature.

**Input** - Live camera preview. - User-selected image from the photo
library as an optional fallback. - User correction when the detected
make or model is incorrect.

**Recognition** - Detect that a vehicle is present in the frame. -
Estimate manufacturer, model, and approximate model year or generation
when supported. - Distinguish between a confident match, a probable
match, and an unknown vehicle. - Do not force a specific identification
when confidence is low. - Allow the user to manually search for or
correct the vehicle.

**Vehicle result card**

  -----------------------------------------------------------------------
  Field                               Description
  ----------------------------------- -----------------------------------
  Make                                Recognized manufacturer

  Model                               Recognized model or model family

  Year / Era                          Exact year only when supported;
                                      otherwise show an approximate range
                                      or era

  Vehicle type                        Sedan, coupe, SUV, pickup, van,
                                      motorcycle, etc.

  Body style                          Hatchback, convertible, wagon, and
                                      similar classifications

  Estimated value                     Optional indicative range from a
                                      licensed or reputable data source;
                                      otherwise omit

  Identification confidence           High, medium, or low, with a
                                      plain-language explanation

  Source                              Data provider or "visual estimate"
                                      where applicable
  -----------------------------------------------------------------------

**Explicitly prohibited or unsupported fields** - Door lock state. -
Alarm state. - Immobilizer state. - Tracker presence or tracker level. -
Keyless-entry vulnerabilities. - Whether the vehicle can be started or
stolen. - Owner identity, home address, registration details, or private
records.

The original game may show fictional security and theft-related details.
A real phone camera cannot reliably establish these facts, and this app
must not imply that it can.

### 3.2 Point-of-Interest Scanner --- P1

Allow the user to scan a landmark, sculpture, mural, public artwork, or
other notable public object.

**Result card** - Detected subject or place name, if known. - Category
(landmark, public art, architecture, nature, or other). - Short
description. - Approximate location, only with the user's location
permission. - Identification confidence. - Save-to-collection action.

The feature should not identify private individuals, private residences,
or sensitive locations. If the subject cannot be identified, offer a
manual title and category instead.

### 3.3 Scan History and Collection --- P0

Users can save scans locally and browse them later.

**Collection capabilities** - Grid and list layouts. - Thumbnail, title,
category, and scan date. - Search by title, make, model, or category. -
Filter by Vehicles and Places. - Open a saved result. - Edit a
user-created title or note. - Delete one scan or clear the collection. -
Mark favorite scans.

Saving is opt-in. The app must not silently retain camera frames.

### 3.4 Manual Search --- P1

Provide a manual lookup route for cases where camera recognition fails.

-   Search vehicles by make, model, and year.
-   Show matching results in a compact list.
-   Let the user select a result and save it.
-   Label manually selected information as user-selected rather than
    camera-identified.

### 3.5 Settings --- P0

Include: - Haptics on/off. - Sound effects on/off. - Camera permission
status and a link to system settings. - Location permission status and a
link to system settings. - Clear scan history. - Export saved scans. -
Privacy information. - About, credits, and third-party data-source
disclosures.

------------------------------------------------------------------------

## 4. Screens and Navigation

### 4.1 App launch / Scanner

The default landing screen.

**Layout** - Full-screen camera preview when permission is granted. -
Dark, minimal top status area. - WAINK IT wordmark. - Vehicle / Places
mode selector. - Central targeting reticle. - Bottom scan control. -
Small access to Collection and Settings.

**States** - Camera initializing. - Ready to scan. - Subject detected. -
Scanning. - Scan successful. - No subject found. - Recognition
unavailable / offline. - Camera permission denied.

### 4.2 Scan Result

A result panel appears over or slides up from the bottom of the scanner.

**Layout** - Subject thumbnail. - Main identification. - Category and
confidence indicator. - Key-value information rows. - Save button. -
Scan again button. - Close / back control.

The result should be glanceable. Avoid turning it into a long report.

### 4.3 Collection

A browsable library of saved scans.

**Layout** - Header and search field. - Vehicles / Places filter. -
Favorites filter. - Two-column image grid on phones, with an optional
list view. - Empty state explaining how to save a scan.

### 4.4 Saved Scan Detail

Shows the full saved record, user notes, source information, and date
saved. Allows editing the note, favoriting, exporting, or deleting.

### 4.5 Settings

A straightforward settings list grouped by App Experience, Permissions,
Data, and About.

------------------------------------------------------------------------

## 5. Visual Design Direction

### 5.1 Design intent

The interface should feel like a fictional, slightly underground utility
app: modern, compact, confident, and functional. It should evoke the
scanner interaction in GTA VI without copying its exact screen
composition or assets.

### 5.2 Visual characteristics

-   Dark charcoal / near-black foundation.
-   Restrained high-visibility accent color for scan states and
    important actions.
-   Thin targeting lines and corner brackets.
-   Crisp typography with strong numeric readability.
-   Compact uppercase labels for metadata.
-   Subtle gradients and translucent panels over the camera preview.
-   Short, purposeful transitions.
-   No excessive glassmorphism, neon overload, or decorative clutter.

### 5.3 Motion and haptics

-   Target frame gently locks onto a detected subject.
-   Scan action triggers a short progress sweep or reticle animation.
-   Successful scan produces a brief confirmation pulse.
-   Result card slides into view.
-   Use light haptic feedback for scan start and success.
-   Respect system reduced-motion preferences.
-   All animation must remain smooth on supported mid-range devices.

### 5.4 Accessibility

-   Support Dynamic Type / system font scaling where practical.
-   Maintain readable contrast over both dark and bright camera scenes.
-   Do not communicate confidence or scan status through color alone.
-   Provide accessible labels for all controls.
-   Ensure scan controls are large enough for touch.
-   Support VoiceOver and TalkBack for navigation and result cards.

------------------------------------------------------------------------

## 6. Technical Architecture

### 6.1 Recommended initial stack

The first implementation should prioritize a single codebase and
local-first behavior.

-   **Framework:** React Native with Expo and TypeScript.
-   **Camera:** Expo Camera or a compatible camera module with live
    preview and image capture.
-   **Navigation:** Expo Router.
-   **Local persistence:** SQLite or another reliable local database.
-   **Preferences:** Secure, platform-appropriate local key-value
    storage.
-   **Image processing:** On-device processing where practical.
-   **Vehicle recognition:** A replaceable recognition service
    abstraction. Start with a mocked/demo provider if a suitable model
    or API is not configured.
-   **Data enrichment:** Optional provider adapter for public vehicle
    specifications. Do not scrape sites or assume a data provider is
    free.
-   **Build targets:** iOS and Android.

Use current stable package versions compatible with the selected Expo
SDK. Pin dependencies and document any native configuration
requirements.

### 6.2 Architecture boundaries

Separate the app into these layers:

1.  **Presentation** --- screens, components, animations, and
    navigation.
2.  **Domain** --- scan models, confidence rules, validation, and
    collection operations.
3.  **Recognition** --- camera image input and vehicle / POI
    identification adapters.
4.  **Data providers** --- optional vehicle specification and
    place-information providers.
5.  **Persistence** --- local database, image files, settings, and
    export.

The UI must not depend directly on a particular recognition vendor. A
provider can be replaced without rewriting the scanner screen.

### 6.3 Suggested project structure

``` text
src/
  app/
    (tabs)/
      scanner.tsx
      collection.tsx
      settings.tsx
    scan/
      result.tsx
      [scanId].tsx
  components/
    scanner/
      CameraViewport.tsx
      TargetReticle.tsx
      ScanButton.tsx
      ScanStatus.tsx
    results/
      VehicleResultCard.tsx
      PlaceResultCard.tsx
      DataRow.tsx
      ConfidenceIndicator.tsx
    collection/
      ScanGrid.tsx
      ScanListItem.tsx
  features/
    scanner/
      scanner.controller.ts
      scanner.types.ts
    recognition/
      recognition.types.ts
      recognition.service.ts
      providers/
        mock.provider.ts
    collection/
      collection.service.ts
  data/
    database.ts
    repositories/
      scan.repository.ts
      settings.repository.ts
  services/
    haptics.ts
    image-storage.ts
    export.ts
  theme/
    colors.ts
    typography.ts
    spacing.ts
  utils/
    confidence.ts
    dates.ts
```

This is a suggested organization, not a requirement to create empty
files for every entry. Keep the implementation cohesive and avoid
unnecessary abstraction.

------------------------------------------------------------------------

## 7. Data Model

### 7.1 Scan record

``` ts
type ScanCategory = "vehicle" | "place";

type ConfidenceLevel = "high" | "medium" | "low" | "unknown";

interface ScanRecord {
  id: string;
  category: ScanCategory;
  title: string;
  subtitle?: string;
  thumbnailUri?: string;

  identification: {
    make?: string;
    model?: string;
    year?: number;
    yearRange?: [number, number];
    vehicleType?: string;
    bodyStyle?: string;
    placeName?: string;
    placeType?: string;
  };

  confidence: {
    level: ConfidenceLevel;
    score?: number;
    explanation?: string;
  };

  specifications?: Record<string, string | number | boolean | null>;
  source?: {
    provider: string;
    label?: string;
    retrievedAt?: string;
  };

  userNote?: string;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}
```

Do not store unsupported vehicle-security properties in this model.

### 7.2 Local storage rules

-   Store scan metadata locally by default.
-   Store thumbnails only after the user chooses to save a scan.
-   Avoid retaining original full-resolution frames unless the user
    explicitly opts in.
-   Provide deletion that removes both the database record and its
    locally stored image.
-   Do not upload images in the background.
-   If a remote recognition provider is used, explain what image data is
    sent, to whom, and why before the first upload.

------------------------------------------------------------------------

## 8. Recognition and Confidence

### 8.1 Recognition contract

The recognition layer should return structured data, not UI components.

``` ts
interface RecognitionResult {
  category: ScanCategory | "unknown";
  title?: string;
  identification: ScanRecord["identification"];
  confidence: ScanRecord["confidence"];
  thumbnailUri?: string;
  warnings?: string[];
}
```

### 8.2 Confidence behavior

-   **High:** Display the identification normally.
-   **Medium:** Display "Likely" or "Possible match" and allow
    correction.
-   **Low:** Avoid presenting the guess as fact; offer manual search.
-   **Unknown:** Display "Couldn't identify this subject" with retry and
    manual-entry options.

Confidence scores must come from the recognition provider or a
documented calibration process. Do not invent a confidence percentage.

### 8.3 Demo mode

A complete app should be runnable before a paid recognition API is
configured.

Implement a mock provider that returns clearly labeled sample results.
Include a visible Demo Mode indicator and never present mock data as a
real camera identification.

------------------------------------------------------------------------

## 9. Privacy, Security, and Legal Requirements

1.  Camera access is requested only when the user enters scanner mode.
2.  Location access is optional and requested only for place-related
    functionality that needs it.
3.  No facial recognition, person identification, or license-plate
    recognition.
4.  No attempt to infer vehicle ownership, private registration
    information, security systems, or theft susceptibility.
5.  Camera images remain on-device unless the user is clearly informed
    and consents to a remote recognition request.
6.  No account or analytics SDK is required for the MVP.
7.  Provide a clear privacy page and a way to delete all locally saved
    data.
8.  Do not use GTA VI screenshots, extracted textures, logos, or
    proprietary typefaces without permission.
9.  Use an original app icon, wordmark, sounds, animations, and UI
    assets.
10. Describe the product as an unofficial fan-inspired app; do not imply
    Rockstar endorsement.

------------------------------------------------------------------------

## 10. Performance and Reliability

-   Camera preview should remain smooth on supported devices.
-   Do not run expensive recognition continuously on every camera frame.
-   Trigger recognition only after the user initiates a scan, unless a
    future opt-in live-detection mode is added.
-   Show progress and allow cancellation for operations that take
    noticeable time.
-   Handle camera interruption, app backgrounding, permission changes,
    and device rotation.
-   Handle offline mode gracefully.
-   Cache provider results where licensing permits.
-   Avoid blocking the UI while recognition or database work is running.
-   Ensure saved scans remain available without an internet connection.

------------------------------------------------------------------------

## 11. MVP Scope and Priorities

### P0 --- Required for first usable release

-   [ ] Expo + TypeScript project setup.
-   [ ] Scanner home screen and camera permission flow.
-   [ ] Vehicle / Places mode selector.
-   [ ] Target reticle and press-and-hold scan interaction.
-   [ ] Scan animation, loading, success, and failure states.
-   [ ] Recognition-provider interface and working demo provider.
-   [ ] Vehicle result card with confidence and source labels.
-   [ ] Save scans locally.
-   [ ] Collection screen and saved scan detail.
-   [ ] Delete scans and clear collection.
-   [ ] Settings for haptics, sound, and permissions.
-   [ ] Privacy and About screens.
-   [ ] No fabricated security or ownership information.

### P1 --- Follow-up release

-   [ ] Real vehicle make/model recognition provider.
-   [ ] Manual vehicle search and correction.
-   [ ] Public point-of-interest recognition.
-   [ ] Optional public vehicle specification enrichment.
-   [ ] Favorites, notes, and collection filters.
-   [ ] Export collection as JSON or CSV.
-   [ ] Improved offline caching.

### P2 --- Possible future work

-   [ ] User-created scan categories.
-   [ ] Optional map view for saved public places.
-   [ ] Shareable scan cards that exclude sensitive metadata.
-   [ ] Additional visual themes.
-   [ ] Optional account-based sync, only if there is a demonstrated
    need.
-   [ ] More advanced on-device recognition.

------------------------------------------------------------------------

## 12. Acceptance Criteria

The MVP is considered complete when:

1.  A first-time user can launch the app and understand how to start a
    scan.
2.  Camera permission is handled correctly for granted, denied, and
    restricted states.
3.  The viewfinder and targeting frame render without blocking
    navigation.
4.  The user can initiate and cancel a scan.
5.  The app displays a result, a clearly labeled demo result, or a
    useful failure state.
6.  Low-confidence results are not presented as confirmed
    identifications.
7.  A user can save a result and find it after closing and reopening the
    app.
8.  A user can open, favorite, edit the note on, and delete a saved
    scan.
9.  The app works without a backend and does not require account
    creation.
10. No UI claims to detect a vehicle's lock, alarm, tracker, owner, or
    theft risk.
11. Camera images are not silently uploaded or retained.
12. Core screens are usable with screen readers and reduced-motion
    settings.
13. The project builds successfully for the selected iOS and Android
    targets.

------------------------------------------------------------------------

## 13. Implementation Guidance for the Coding Agent

Build the product as a real, runnable application---not a static mockup.

-   Start by inspecting the existing repository and preserving its
    established conventions.
-   If the repository is empty, initialize the Expo + TypeScript
    structure described above.
-   Implement the complete navigation and all P0 screens.
-   Use reusable components for the reticle, scan button, status
    display, result rows, and collection cards.
-   Keep recognition behind an interface and make Demo Mode work
    end-to-end.
-   Persist saved scans locally; do not substitute hard-coded collection
    cards for actual persistence.
-   Include realistic loading, empty, permission-denied, error, and
    offline states.
-   Do not leave primary buttons inert.
-   Do not claim real vehicle identification works until a real provider
    has been integrated and tested.
-   Do not invent vehicle-security data or imply that the app can
    inspect hidden systems.
-   Add a README with setup, run, build, permissions, and
    provider-configuration instructions.
-   Run TypeScript checks and the available test/build commands before
    considering the MVP finished.
-   Prefer complete, working features over placeholder screens.

**Definition of done:** A user can install and launch the app, open the
scanner, complete a demo scan, view a polished result, save it, and
revisit it from the local collection---with no backend account or paid
API required.

------------------------------------------------------------------------

## 14. Reference Notes

The product concept is based on public descriptions of WAiNK / WAINK IT
in *Grand Theft Auto VI*. Public game guides describe it primarily as a
phone-based scanner for vehicles and selected points of interest.
Vehicle scan information is reported to include identification and
game-specific details such as access, security, tracker, and value. This
specification deliberately adapts the safe, feasible parts of that
interaction for a real-world app and excludes claims that a consumer
phone can detect hidden vehicle security systems.

Useful background reading: - [GTA How To --- WAINK IT
app](https://gtahowto.com/gta6/wiki/features/waink-it-app) -
[AllThingsHow --- GTA 6 WAiNK app
explained](https://allthings.how/gta-6-waink-app-explained-how-to-open-scan-locations/) -
[GTA 6 Everything --- WAiNK](https://www.gta6everything.com/apps/waink)

These are third-party guides, not official Rockstar product
documentation. Verify game details independently before treating them as
official canon.
