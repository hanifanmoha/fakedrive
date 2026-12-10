Add this as the updated routing and default drive requirement. I've incorporated it into the full document.

# FakeDrive Requirements

## 1. Project Overview

Build a lightweight web application that allows users to temporarily transfer data between devices without requiring authentication or user accounts.

The application acts as a shared container (drive/box) identified by a unique 8-character alphanumeric ID.

Anyone who knows the box ID can access its contents from any device.

### Primary Use Case

During development, I sometimes need to transfer debugging information between devices.

For example:

1. Open the application on a mobile device.
2. The application automatically opens the user's default drive.
3. Paste a debug log or upload a file.
4. Open the same drive on a PC using its ID.
5. View and retrieve the previously submitted content.

## 2. Technology Stack

- Frontend / Backend: Next.js
- Language: TypeScript
- Database: MongoDB
- Architecture: Next.js full-stack application

## 3. Routing and Default Drive

### 3.1. Default Drive

Every browser should have its own default drive.

- When a user visits the root URL (`/`), check browser local storage for an existing default drive ID.
- If an ID exists, redirect the user to `/{driveId}`.
- If no ID exists, generate a new unique 8-character alphanumeric ID.
- Store the generated ID in browser local storage.
- Redirect the user to `/{driveId}`.
- The default drive ID must persist across browser refreshes and browser restarts.

The default drive is not tied to an authenticated user. It is simply a drive ID associated with that browser's local storage.

### 3.2. Direct Drive Access

Users can manually access other drives.

- Each drive has its own URL path: `/{driveId}`.
- Opening a URL with a valid drive ID should display that drive.
- Users can share the URL with other devices or people.
- Accessing another drive must not overwrite the browser's default drive ID.
- The default drive ID remains unchanged when navigating between different drives.

### 3.3. Navigation

The drive page should provide a way to:

- View the current drive ID.
- Copy the current drive URL.
- Navigate back to the user's default drive.
- Open another drive by entering its ID.

## 4. Core Concepts

### Drive

A drive is a shared container for storing items.

Properties:

- A drive is a logical group of items identified by an 8-character alphanumeric ID.
- The ID is case-insensitive; no separate drive document is stored.
- Any valid ID is a usable drive, including one with no items.
- Anyone who knows the ID can access the drive.
- No login or registration is required.
- Each drive normally contains no more than 10 active items.

### Item

An item represents a piece of content stored inside a drive.

Supported content:

- Text: Plain text, debug logs, JSON strings, etc.
- Image: Uploaded images.
- File: General file uploads.

Each item should have:

- Unique ID.
- Type (text, image, file).
- Content.
- Original filename, when applicable.
- MIME type, when applicable.
- File size, when applicable.
- Creation timestamp.

## 5. Functional Requirements

### 5.1. Drive Management

- The root page automatically generates a random 8-character alphanumeric default ID if none is stored in local storage.
- Users can open any valid drive ID by entering it; no drive existence check or creation step is required.
- Users can access the same drive from different devices.
- Display the drive ID prominently so users can copy and share it.
- A valid drive ID with no items should display an empty drive.

### 5.2. Item Management

- Users can add text items to a drive.
- Users can upload images and general files.
- Users can view all items in a drive.
- Users can manually delete individual items.
- Users can copy text content to the clipboard.
- Users can preview images.
- Users can download uploaded files.
- A drive must reject new items when it already contains 10 active items.
- Display the current item count, e.g. `3/10`.

### 5.3. Drag and Drop Input

The drive page must provide a unified input area that supports:

- Typing or pasting text.
- Dragging and dropping text.
- Dragging and dropping image files.
- Dragging and dropping general files.
- Selecting files using the native file picker.

Expected behavior:

- Dropped text should be stored as a text item.
- Dropped files should be stored as file items.
- Image files should be recognized and displayed as image items.
- Users should receive visual feedback when dragging content over the drop area.
- Support both desktop drag-and-drop and mobile file selection.

### 5.4. Cross-device Access

- Changes made to a drive must be persisted in MongoDB.
- When another device opens the same drive, it should retrieve the same items.
- Provide a way to refresh the contents.
- Preferably, new items should appear automatically without requiring manual refresh. Lightweight polling is acceptable.

## 6. Data Persistence and Expiration

### 6.1. Retention Policy

All items have a maximum lifetime of 1 hour.

- Each item must have a creation timestamp.
- An item expires when it is older than 1 hour.
- No background cron job or scheduled cleanup process is required.
- Every time the application queries a drive, it must first remove expired items from that drive.
- Expired items must not be returned to the client.
- The expiration policy applies to all item types.

### 6.2. Manual Deletion

- Users must be able to manually delete individual items.
- Manual deletion should immediately remove the item from MongoDB.
- Deleting an item must update the displayed item count.

### 6.3. Capacity

- Each drive can contain a maximum of 10 active items.
- Expired items should be removed before checking the capacity limit.
- Check the current item count before insertion. Concurrent requests may race and exceed the limit briefly.

## 7. File Storage

All application data must be stored in MongoDB.

For uploaded images and files:

- Convert binary content into Base64 before storing it.
- Store Base64 content directly in MongoDB.
- Do not use external object storage services.
- Maximum file size: 5 MB per file.
- The 5 MB limit should be configurable.
- Store the original filename and MIME type.
- Validate file size before accepting uploads.
- Ensure files can be reconstructed and downloaded correctly.

Note: Base64 increases the original file size by approximately 33%. Account for this when designing MongoDB documents.

## 8. User Interface

Keep the UI minimal, responsive, and mobile-friendly.

### Root Page (`/`)

- Automatically resolve the browser's default drive.
- Redirect to `/{driveId}`.
- Generate and persist a default drive ID if one does not exist.

### Drive Page (`/{driveId}`)

Provide:

- Current drive ID prominently displayed.
- Copy drive URL button.
- Button/link to return to the default drive.
- Input to navigate to another drive.
- Current item count (`X/10`).
- Unified text/file input area with drag-and-drop support.
- List of existing items.
- Delete action for each item.
- Copy action for text items.
- Image preview.
- Download action for files.

## 9. Data Model

### FakeDrive Item

- `_id`
- `driveId`
- `type`
- `content` (text or Base64)
- `filename`
- `mimeType`
- `size`
- `createdAt`

This is the only MongoDB document model. There is no separate Drive document; `driveId` groups items, and a valid ID with no matching items represents an empty drive.

## 10. Non-functional Requirements

- Simple deployment and configuration.
- Responsive UI.
- Fast loading and minimal dependencies.
- Handle concurrent requests without corrupting stored items; the capacity check is best-effort under simultaneous writes.
- Validate uploaded files and enforce size limits on the server side.
- Avoid exposing internal MongoDB identifiers to users.
- Handle invalid drive IDs and upload failures gracefully.
- Avoid unnecessary background workers or infrastructure.

## 11. Out of Scope (MVP)

- User registration and authentication.
- User profiles.
- Private or permission-based drives.
- Folders or nested collections.
- Editing existing items.
- Rich text editor.
- End-to-end encryption.
- External file storage.
- Scheduled cleanup jobs.

## 12. Acceptance Criteria

1. Visiting `/` automatically redirects to the browser's default drive.
2. A default drive ID is generated if none exists in local storage.
3. The default drive ID persists across browser restarts.
4. Users can access other drives through `/{driveId}`.
5. Navigating to another drive does not overwrite the default drive ID.
6. Users can open any valid drive ID without authentication, even when it has no items.
7. Users can add text by typing, pasting, or dropping it.
8. Users can upload images and general files through drag-and-drop or file selection.
9. Files up to 5 MB are accepted.
10. All data is stored in MongoDB.
11. All devices opening the same drive can see its contents.
12. Users can copy text, preview images, and download files.
13. Users can manually delete individual items.
14. The system checks the 10-item limit before adding an item; simultaneous requests may briefly exceed it.
15. Items older than 1 hour are removed when their drive is queried.
16. No cron job or scheduled cleanup process is required.
17. The application works on mobile and desktop.

## 13. Implementation Guidelines

- Prioritize a working MVP with a simple architecture.
- Avoid overengineering.
- Keep the application easy to run locally and deploy.
- Enforce all important constraints on the backend, not just the frontend.
- Check the active item count before insertion; a race between concurrent requests may briefly exceed the 10-item limit.
- Ensure expired items are cleaned up before returning drive contents or accepting new items.
- Do not introduce external services unless explicitly required.
- Use Next.js App Router.
- Keep the default drive ID management on the client side using local storage.