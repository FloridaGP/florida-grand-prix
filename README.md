# Florida Grand Prix Meet Hub

## Publish with GitHub Pages

1. Extract this ZIP and upload its contents to your GitHub repository. Keep the folders intact so the repository contains `docs/index.html`.
2. In the repository, open **Settings → Pages**. Choose **Deploy from a branch**, then select **main** and **/docs**. Save.
3. When GitHub displays the Pages URL, open it and check the homepage.

The public site is in `docs/`. It includes the meet artwork, Stride's audio and animation, the weather widget, and the registration and parking links from the saved Meet Hub. The current checkout links were carried over as written. Review the parking and admission copy before public launch. The saved site still lists $5 general parking and $7 VIP parking online, with spectator admission pending.

## Live features and original source

The Pages site links to the existing Meet Hub for organizer reports, event timers, and the admin dashboard. These features depend on the hosted backend and its access settings. The ZIP contains no live data or credentials.

`source/` contains the original editable Meet Hub source from saved version 21 (commit `157468a15479196d5557e6bc54c7b7ade7044b30`). Run `node scripts/build.mjs` from that folder to recreate the original server build. The original Worker expects the Sites authentication gateway, an R2 bucket binding named `BUCKET`, and the `ADMIN_EMAIL` environment variable.
