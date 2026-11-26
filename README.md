# Link Redirect Notifier

![Link Redirect Notifier icon](redirect-noti/icons/icon-128.png)

A Chrome extension that alerts you when a link you click redirects to a different URL.

[More info at feriors.com](https://feriors.com/)

## Install

1. On GitHub, choose **Code → Download ZIP** and extract the archive, or clone this repository.
2. Open Chrome and go to `chrome://extensions`.
3. Turn on **Developer mode**, then click **Load unpacked**.
4. Select the `redirect-noti` folder that contains `manifest.json`.
5. Open Chrome’s Extensions menu and pin **Link Redirect Notifier** to the toolbar.

## Use the extension

- Click a link. If it redirects, a notice on the destination page shows the URL you clicked and the final URL.
- Click the extension icon to see up to 25 recent redirects.

The notice appears as soon as Chrome confirms the destination, even if the page is still loading.

## Manage redirect history

In the history popup, use **Clear history automatically** to delete entries after **1 day, 7 days, 30 days, 3 months, or 1 year**. The extension counts from when each redirect was detected. It removes expired entries when you change the setting or open the history popup and checks periodically while Chrome is running.

By default, you clear history manually. Click **Clear history** to delete all entries at once. Chrome stores the history and your setting locally in your browser profile.

## Supported redirects

- Supports HTTP and HTTPS links, including links opened in a new tab with Ctrl/Cmd+click, middle-click, `target="_blank"`, or **Open link in new tab**.
- Detects server redirects and client redirects that occur within 30 seconds of the click.
- The extension runs on web pages. Chrome restricts extensions on internal pages such as `chrome://`.
