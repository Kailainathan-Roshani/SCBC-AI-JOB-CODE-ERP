# CTFS — Association, Society & Committee Management System

A React and Firebase Firestore management workspace with a live dashboard, exactly eight connected management modules, and PDF/Excel report exports. No authentication screens are included.

## Setup

1. Install Node.js 20+ and npm.
2. In Firebase Console, create a Firebase project and register a web app.
3. Enable Cloud Firestore and create a database. Add a Firestore security ruleset appropriate to your deployment and signed-in operators before using real association data.
4. Copy `.env.example` to `.env.local` and fill in the Firebase web-app configuration values. Firebase web configuration is client-visible; never use a service-account key in this app.
5. Run `npm install`, then `npm run dev`.

The app writes records to these Firestore collections: `associations`, `members`, `committees`, `memberships`, `meetings`, `events`, and `transactions`. Reports are generated from live collection data and exported locally; they do not create a ninth operational module.

## Modules

1. Association management
2. Member management
3. Committee management
4. Membership management
5. Meeting management
6. Event management
7. Financial management
8. Report management

The dashboard aggregates Firestore records in real time. CRUD screens include browser validation, search, status filtering where relevant, pagination, CSV export, delete confirmation, and success/error notifications. Report management provides PDF and Excel exports.

## Data and security

This application intentionally has no login or registration UI, as requested. Firebase client configuration does not provide authorization. Configure restrictive Firestore Security Rules or add a trusted authentication layer before deploying or entering sensitive personal information. Do not enable unrestricted production access.
