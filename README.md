# Link Redirect Notifier

![Link Redirect Notifier icon](redirect-noti/icons/icon-128.png)

A Chrome extension that alerts you when a link you click redirects to a different URL.

[More info at feriors.com](https://feriors.com/) · [ภาษาไทย](#ภาษาไทย)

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

In the history popup, choose to delete entries automatically after **1 day, 7 days, 30 days, 3 months, or 1 year**. The extension counts from when each redirect was detected. It removes expired entries when you change the setting or open the history popup and checks periodically while Chrome is running.

By default, you clear history manually. Click **Clear history** (ล้างประวัติ) to delete all entries at once. Chrome stores the history and your setting locally in your browser profile.

## Supported redirects

- Supports HTTP and HTTPS links, including links opened in a new tab with Ctrl/Cmd+click, middle-click, `target="_blank"`, or **Open link in new tab**.
- Detects server redirects and client redirects that occur within 30 seconds of the click.
- The extension runs on web pages. Chrome restricts extensions on internal pages such as `chrome://`.

---

## ภาษาไทย

Chrome Extension สำหรับแจ้งเตือนเมื่อผู้ใช้คลิกลิงก์แล้วหน้าเว็บเปลี่ยนเส้นทาง (redirect)

### วิธีติดตั้ง

1. ดาวน์โหลดซอร์สจาก **Code → Download ZIP** บน GitHub แล้วแตกไฟล์ หรือโคลน repository
2. เปิด Chrome ไปที่ `chrome://extensions`
3. เปิด **Developer mode** ที่มุมขวาบน แล้วกด **Load unpacked**
4. เลือกโฟลเดอร์ `redirect-noti` ที่มีไฟล์ `manifest.json`
5. เปิดเมนูส่วนขยายของ Chrome แล้วปักหมุด **Link Redirect Notifier** เพื่อให้เปิดประวัติได้จากแถบเครื่องมือ

### การใช้งาน

- คลิกลิงก์แบบปกติบนหน้าเว็บ
- หากลิงก์มี server redirect หรือ client redirect จะมีป๊อปอัปบนหน้าปลายทาง แสดง URL ที่คลิกและ URL ปลายทาง
- กดไอคอนส่วนขยายเพื่อดูประวัติ redirect ล่าสุดสูงสุด 25 รายการ

ป๊อปอัปจะแสดงทันทีที่ Chrome ยืนยันหน้าปลายทาง โดยไม่รอให้ทรัพยากรทั้งหมดของหน้าเว็บโหลดเสร็จ

### ล้างประวัติ

ในหน้าประวัติ เลือก **ล้างประวัติอัตโนมัติ** หลัง **1 วัน, 7 วัน, 30 วัน, 3 เดือน หรือ 1 ปี** ระบบนับอายุจากเวลาที่ตรวจพบแต่ละรายการ และตรวจลบรายการที่หมดอายุทันทีเมื่อเปลี่ยนการตั้งค่าหรือเปิดประวัติ รวมถึงตรวจเป็นระยะขณะ Chrome ทำงาน

ค่าเริ่มต้นคือ **ล้างด้วยตนเอง** ใช้ปุ่ม **ล้างประวัติ** เพื่อลบทั้งหมดได้ทุกเมื่อ ประวัติและการตั้งค่าเก็บอยู่ในโปรไฟล์ Chrome บนเครื่องของคุณ

### ขอบเขต

- รองรับลิงก์ `http` และ `https` รวมทั้งลิงก์ที่เปิดแท็บใหม่ด้วย `target="_blank"`, Ctrl/Cmd+คลิก, คลิกกลาง และเมนู **Open link in new tab**
- ตรวจจับ client redirect ที่เกิดภายใน 30 วินาทีหลังคลิกลิงก์
- ไม่ทำงานบนหน้า Chrome ภายใน เช่น `chrome://` เพราะ Chrome ไม่อนุญาตให้ inject ส่วนขยายลงในหน้านั้น
- จะไม่แจ้งเตือนเมื่อ URL ปลายทางถูกเปิดตามปกติโดยไม่มี redirect
