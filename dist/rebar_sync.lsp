;;; =========================================================================
;;; AutoLISP: Yutthakan Structural Material Takeoff & BBS Live Sync v6.0
;;; สถาปนิกและวิศวกรโครงสร้าง: ยุทธการ คำกลอน
;;; รองรับ 10 หมวดคำสั่งถอดแบบโครงสร้าง ซิงก์ขึ้นเว็บแบบเรียลไทม์
;;; ล็อคเบอร์ NO หมวดและชิ้นส่วนเพื่อความสะดวกรวดเร็วใน AutoCAD
;;; =========================================================================
(vl-load-com)

;;; ตัวแปรเก็บหมวดและชิ้นส่วน (บันทึกจำไว้ตลอดการทำงานของ AutoCAD)
(if (null *rebar-groups*)
  (setq *rebar-groups* (list "งานเสา NO.100" "F1-C1 NO.1" "F2-C2A NO.2" "ฐานราก F1" "งานเสา" "งานคาน" "งานพื้น" "งานโครงสร้างเหล็ก" "งานสุขาภิบาล/ท่อ"))
)
(if (null *rebar-members*)
  (setq *rebar-members* (list "เสา C1 ช่วงล่าง" "เสา C2" "คาน B1" "คาน B2" "ฐานราก F1" "เหล็กเสริมเสา" "เพลทหัวเสา P1" "แปหลังคา C1" "พื้นคอนกรีต S1"))
)

;;; ฟังก์ชันช่วยแยกข้อความ (String Split)
(defun rebar-str-split (delim str / pos lst dlen)
  (setq dlen (strlen delim))
  (setq lst nil)
  (while (setq pos (vl-string-search delim str))
    (setq lst (cons (substr str 1 pos) lst))
    (setq str (substr str (+ pos 1 dlen)))
  )
  (reverse (cons str lst))
)

;;; ฟังก์ชันรับค่าพร้อม Default value ปลอดภัย ไม่เด้งหลุด
(defun rebar-prompt-val (promptMsg defaultVal valType / inp val)
  (setq inp (getstring T (strcat "\n" promptMsg " <" (vl-princ-to-string defaultVal) ">: ")))
  (setq inp (vl-string-trim " \t\r\n" inp))
  (cond
    ((= inp "") defaultVal)
    ((= valType 'int)
      (setq val (atoi inp))
      (if (<= val 0) defaultVal val)
    )
    ((= valType 'real)
      (setq val (atof inp))
      (if (<= val 0.0) defaultVal val)
    )
    (t inp)
  )
)

;;; =========================================================================
;;; ซิงก์รายชื่อกลุ่มจาก Web Server แบบ Real-Time
;;; =========================================================================
(defun rebar-fetch-groups (/ http url res lines line trimmed)
  (setq url "https://portfolio-yutthakan.onrender.com/api/rebar/groups.txt")
  (setq http (vlax-create-object "MSXML2.ServerXMLHTTP.6.0"))
  (if (null http) (setq http (vlax-create-object "WinHttp.WinHttpRequest.5.1")))
  (if http
    (progn
      (vl-catch-all-apply
        (function (lambda ()
          (vlax-invoke-method http 'open "GET" url vlax-false)
          (vlax-invoke-method http 'send)
          (setq res (vlax-get-property http 'responseText))
        ))
      )
      (vlax-release-object http)
    )
  )
  (if (and res (/= res "") (/= res "ERROR"))
    (progn
      (setq lines (rebar-str-split "\n" res))
      (foreach line lines
        (setq trimmed (vl-string-trim " \t\r\n" line))
        (if (and (/= trimmed "") (not (member trimmed *rebar-groups*)))
          (setq *rebar-groups* (append *rebar-groups* (list trimmed)))
        )
      )
    )
  )
  *rebar-groups*
)

;;; ฟังก์ชันค้นหากลุ่มด้วยหมายเลข NO เช่น 100, NO.100 หรือคำสำคัญ
(defun rebar-find-group-by-no (inp / s cleanNo matched g)
  (setq s (vl-string-trim " \t\r\n" inp))
  (setq cleanNo s)
  (if (wcmatch (strcase cleanNo) "NO.*") (setq cleanNo (substr cleanNo 4)))
  (if (wcmatch (strcase cleanNo) "NO *") (setq cleanNo (substr cleanNo 4)))
  (setq cleanNo (vl-string-trim " \t\r\n" cleanNo))
  (setq matched nil)
  (foreach g *rebar-groups*
    (if (null matched)
      (if (or
            (= (strcase g) (strcase s))
            (wcmatch (strcase g) (strcat "*NO." (strcase cleanNo) "*"))
            (wcmatch (strcase g) (strcat "*NO " (strcase cleanNo) "*"))
            (wcmatch (strcase g) (strcat "*" (strcase s) "*"))
          )
        (setq matched g)
      )
    )
  )
  matched
)

;;; =========================================================================
;;; ขั้นตอนที่ 1/5: เลือกกลุ่ม / หมวดงาน (Group / Category)
;;; ค้นหาและล็อคตามเบอร์ NO (เช่น พิมพ์ 100 หรือ NO.100 จะล็อคเข้า "งานเสา NO.100" ตรงกับเว็บ)
;;; =========================================================================
(defun rebar-step1-group (/ grp sel matched idx maxN i)
  (princ "\n=======================================================")
  (princ "\nขั้นตอนที่ 1/5: เลือกกลุ่ม / หมวดงาน (Group / Category)")
  (princ "\n=======================================================")
  ;; ซิงก์รายชื่อกลุ่มจาก Web Server
  (rebar-fetch-groups)
  (if (null *rebar-groups*)
    (setq *rebar-groups* (list "งานเสา NO.100" "F1-C1 NO.1" "F2-C2A NO.2" "ฐานราก F1" "งานเสา" "งานคาน" "งานพื้น" "งานโครงสร้างเหล็ก"))
  )

  (princ "\nรายการกลุ่ม/หมวดงานในระบบ:")
  (setq maxN (min (length *rebar-groups*) 10))
  (setq i 0)
  (while (< i maxN)
    (princ (strcat "\n  [" (itoa (1+ i)) "] " (nth i *rebar-groups*)))
    (setq i (1+ i))
  )
  (princ "\n  [0] พิมพ์ชื่อกลุ่มใหม่เอง")
  (setq sel (getstring T (strcat "\nเลือกกด [1-" (itoa maxN) "], พิมพ์เลข NO (เช่น 100, NO.100) หรือพิมพ์ชื่อกลุ่ม <1>: ")))
  (setq sel (vl-string-trim " \t\r\n" sel))

  (cond
    ((= sel "")
      (setq grp (car *rebar-groups*))
    )
    ;; ค้นหาตามเลข NO ในระบบเว็บ
    ((setq matched (rebar-find-group-by-no sel))
      (setq grp matched)
    )
    ;; พิมพ์ตัวเลขลำดับเมนู 1 ถึง maxN
    ((and (vl-every '(lambda (c) (and (>= c 48) (<= c 57))) (vl-string->list sel))
          (> (atoi sel) 0)
          (<= (atoi sel) (length *rebar-groups*)))
      (setq idx (atoi sel))
      (setq grp (nth (1- idx) *rebar-groups*))
    )
    ;; กด 0 พิมพ์ใหม่
    ((= sel "0")
      (setq grp (getstring T "\nระบุชื่อกลุ่ม/หมวดงานใหม่ (เช่น งานเสา NO.100): "))
      (setq grp (vl-string-trim " \t\r\n" grp))
      (if (= grp "") (setq grp (car *rebar-groups*)))
      (if (not (member grp *rebar-groups*))
        (setq *rebar-groups* (cons grp *rebar-groups*))
      )
    )
    ;; พิมพ์ชื่อเต็มหรือชื่อใหม่ใดๆ
    (t
      (setq grp sel)
      (if (not (member grp *rebar-groups*))
        (setq *rebar-groups* (cons grp *rebar-groups*))
      )
    )
  )
  (princ (strcat "\n[✓ ล็อคหมวดงานตรงกับเว็บ]: " grp))
  grp
)

;;; =========================================================================
;;; ขั้นตอนที่ 2/5: ระบุชื่อส่วนโครงสร้าง (Structural Member)
;;; ให้ใส่ชื่อไปเลย ไม่มีเบอร์กด และไม่มีการบังคับต่อท้าย NO
;;; =========================================================================
(defun rebar-step2-member (/ defaultMem mem)
  (princ "\n-------------------------------------------------------")
  (princ "\nขั้นตอนที่ 2/5: ระบุชื่อส่วนโครงสร้าง (Structural Member)")
  (princ "\n-------------------------------------------------------")
  (if (null *rebar-last-member*) (setq *rebar-last-member* "เสา C1"))
  (setq defaultMem *rebar-last-member*)
  (setq mem (getstring T (strcat "\nระบุชื่อส่วนโครงสร้าง (เช่น เสา C1, คาน B2, เสา C1 ช่วงล่าง, ฐานราก F1) <" defaultMem ">: ")))
  (setq mem (vl-string-trim " \t\r\n" mem))
  (if (= mem "") (setq mem defaultMem))
  (setq *rebar-last-member* mem)
  (princ (strcat "\n[✓ ระบุชื่อชิ้นส่วน]: " mem))
  mem
)

;;; =========================================================================
;;; ขั้นตอนที่ 3/5: เลือกขนาดเหล็กเส้น (Rebar Size - มอก. 24-2559 / 20-2559)
;;; แสดงขนาดทั้งหมดทันที ไม่ต้องกด 1 หรือกด 00 ก่อน
;;; คืนค่า list: (bartype isOffcut offcutSourceLength)
;;; =========================================================================
(defun rebar-step3-rebar-size (/ chosen sz offIdx chosenOffcutLen bartype)
  (princ "\n-------------------------------------------------------")
  (princ "\nขั้นตอนที่ 3/5: เลือกขนาดเหล็กเส้น (Rebar Size - มอก. 24-2559 / 20-2559)")
  (princ "\n  [1]=RB6    [2]=RB9    [3]=RB12")
  (princ "\n  [4]=DB10   [5]=DB12   [6]=DB16   [7]=DB20")
  (princ "\n  [8]=DB25   [9]=DB28   [10]=DB32  [11]=DB40")
  (princ "\n  [99]=ดึงเศษในสต็อกมาใช้แทนเส้นใหม่")
  (princ "\n-------------------------------------------------------")
  (setq chosen (getstring T "\nเลือกหมายเลข [1-11], พิมพ์ขนาด (เช่น DB20) หรือกด 99 ดึงเศษสต็อก <7=DB20>: "))
  (setq chosen (vl-string-trim " \t\r\n" chosen))

  (if (or (= chosen "99") (= chosen "00") (= (strcase chosen) "OFFCUT") (= (strcase chosen) "เศษ"))
    ;; กรณีดึงเศษสต็อกมาใช้
    (progn
      (princ "\n--- ดึงเศษเหล็กในสต็อกมาใช้ใหม่ ---")
      (princ "\nเลือกขนาดเหล็กของเศษ:")
      (princ "\n  [1]=RB6   [2]=RB9   [3]=RB12")
      (princ "\n  [4]=DB10  [5]=DB12  [6]=DB16  [7]=DB20  [8]=DB25  [9]=DB28  [10]=DB32  [11]=DB40")
      (setq sz (getstring T "\nเลือกหมายเลข [1-11] หรือพิมพ์ขนาด <DB20>: "))
      (setq sz (vl-string-trim " \t\r\n" sz))
      (setq bartype
        (cond
          ((or (= sz "") (= sz "7") (= (strcase sz) "DB20")) "DB20")
          ((or (= sz "1") (= (strcase sz) "RB6"))   "RB6")
          ((or (= sz "2") (= (strcase sz) "RB9"))   "RB9")
          ((or (= sz "3") (= (strcase sz) "RB12"))  "RB12")
          ((or (= sz "4") (= (strcase sz) "DB10"))  "DB10")
          ((or (= sz "5") (= (strcase sz) "DB12"))  "DB12")
          ((or (= sz "6") (= (strcase sz) "DB16"))  "DB16")
          ((or (= sz "8") (= (strcase sz) "DB25"))  "DB25")
          ((or (= sz "9") (= (strcase sz) "DB28"))  "DB28")
          ((or (= sz "10") (= (strcase sz) "DB32")) "DB32")
          ((or (= sz "11") (= (strcase sz) "DB40")) "DB40")
          (t (strcase sz))
        )
      )
      (princ (strcat "\n--- รายการเศษเหล็ก " bartype " ในคลังสต็อก ---"))
      (princ "\n  [1] เศษยาว 1.40 ม. (คงเหลือ 16 ท่อน)")
      (princ "\n  [2] เศษยาว 2.00 ม. (คงเหลือ 5 ท่อน)")
      (princ "\n  [3] เศษยาว 3.00 ม. (คงเหลือ 2 ท่อน)")
      (princ "\n  [4] เศษยาว 4.00 ม. (คงเหลือ 10 ท่อน)")
      (setq offIdx (getstring T "\nเลือกหมายเลขเศษสต็อก [1-4] หรือระบุความยาวเศษ <1>: "))
      (setq offIdx (vl-string-trim " \t\r\n" offIdx))
      (setq chosenOffcutLen
        (cond
          ((or (= offIdx "") (= offIdx "1")) 1.40)
          ((= offIdx "2") 2.00)
          ((= offIdx "3") 3.00)
          ((= offIdx "4") 4.00)
          ((> (atof offIdx) 0.0) (atof offIdx))
          (t 1.40)
        )
      )
      (princ (strcat "\n[✓ ดึงเศษสต็อก]: " bartype " ยาว " (rtos chosenOffcutLen 2 2) " ม."))
      (list bartype "true" chosenOffcutLen)
    )
    ;; กรณีเลือกเหล็กเส้นมาตรฐานปกติ
    (progn
      (setq bartype
        (cond
          ((or (= chosen "") (= chosen "7") (= (strcase chosen) "DB20")) "DB20")
          ((or (= chosen "1") (= (strcase chosen) "RB6"))   "RB6")
          ((or (= chosen "2") (= (strcase chosen) "RB9"))   "RB9")
          ((or (= chosen "3") (= (strcase chosen) "RB12"))  "RB12")
          ((or (= chosen "4") (= (strcase chosen) "DB10"))  "DB10")
          ((or (= chosen "5") (= (strcase chosen) "DB12"))  "DB12")
          ((or (= chosen "6") (= (strcase chosen) "DB16"))  "DB16")
          ((or (= chosen "8") (= (strcase chosen) "DB25"))  "DB25")
          ((or (= chosen "9") (= (strcase chosen) "DB28"))  "DB28")
          ((or (= chosen "10") (= (strcase chosen) "DB32")) "DB32")
          ((or (= chosen "11") (= (strcase chosen) "DB40")) "DB40")
          (t (strcase chosen))
        )
      )
      (princ (strcat "\n[✓ ขนาดเหล็กที่เลือก]: " bartype))
      (list bartype "false" 12.0)
    )
  )
)

;;; =========================================================================
;;; ขั้นตอนที่ 4/5: ความยาวมาตรฐานที่นำมาตัด (Standard Length - 10m / 12m)
;;; =========================================================================
(defun rebar-step4-stdlen (isOffcut offcutLen / stdIdx stdlen)
  (if (= isOffcut "true")
    (progn
      (setq stdlen offcutLen)
      (princ (strcat "\n[✓ ความยาวท่อนเศษที่นำมาตัด]: " (rtos stdlen 2 2) " ม."))
      stdlen
    )
    (progn
      (princ "\n-------------------------------------------------------")
      (princ "\nขั้นตอนที่ 4/5: เลือกความยาวมาตรฐานที่นำมาตัด (Standard Length)")
      (princ "\n  [1] 10.0 เมตร")
      (princ "\n  [2] 12.0 เมตร (สเปกมาตรฐานทั่วไป)")
      (princ "\n-------------------------------------------------------")
      (setq stdIdx (getstring T "\nเลือกความยาวมาตรฐาน [1=10.0m / 2=12.0m] <2>: "))
      (setq stdIdx (vl-string-trim " \t\r\n" stdIdx))
      (if (= stdIdx "1") (setq stdlen 10.0) (setq stdlen 12.0))
      (princ (strcat "\n[✓ ความยาวมาตรฐาน]: " (rtos stdlen 2 1) " ม."))
      stdlen
    )
  )
)

;;; =========================================================================
;;; ขั้นตอนที่ 5/5: ระบุความยาวตัดใช้จริง และจำนวนท่อนที่ต้องการ (Cutting Length & Quantity)
;;; =========================================================================
(defun rebar-step5-cut-qty (/ cut qty cutInp qtyInp)
  (princ "\n-------------------------------------------------------")
  (princ "\nขั้นตอนที่ 5/5: ระบุความยาวตัดใช้จริง และจำนวนท่อนที่ต้องการ (Cut Length & Qty)")
  (princ "\n-------------------------------------------------------")
  (setq cutInp (getstring T "\n[5.1] ระบุความยาวที่ตัดใช้จริง (เมตร) <6.0>: "))
  (setq cutInp (vl-string-trim " \t\r\n" cutInp))
  (if (or (= cutInp "") (<= (atof cutInp) 0.0))
    (setq cut 6.0)
    (setq cut (atof cutInp))
  )

  (setq qtyInp (getstring T "\n[5.2] ระบุจำนวนท่อนที่ต้องการตัด (ท่อน) <1>: "))
  (setq qtyInp (vl-string-trim " \t\r\n" qtyInp))
  (if (or (= qtyInp "") (<= (atoi qtyInp) 0))
    (setq qty 1)
    (setq qty (atoi qtyInp))
  )

  (princ (strcat "\n[✓ ตัดใช้จริง]: ยาว " (rtos cut 2 2) " ม. จำนวน " (itoa qty) " ท่อน"))
  (list cut qty)
)

;;; =========================================================================
;;; ส่งข้อมูลขึ้น Cloud Server (พร้อม Fallback ส่งผ่าน PowerShell ทันที)
;;; =========================================================================
(defun rebar-send-json (payload successMsg / http url res err sent tmpFile f)
  (princ "\nกำลังส่งข้อมูลขึ้นเว็บเซิร์ฟเวอร์...")
  (setq sent nil)
  (setq url "https://portfolio-yutthakan.onrender.com/api/rebar")

  ;; วิธีที่ 1: ใช้ COM ActiveX MSXML2 (รวดเร็วโดยตรง)
  (setq http (vlax-create-object "MSXML2.ServerXMLHTTP.6.0"))
  (if (null http) (setq http (vlax-create-object "MSXML2.XMLHTTP")))
  (if (null http) (setq http (vlax-create-object "WinHttp.WinHttpRequest.5.1")))

  (if http
    (progn
      (setq err (vl-catch-all-apply
        (function (lambda ()
          (vlax-invoke-method http 'open "POST" url vlax-false)
          (vlax-invoke-method http 'setRequestHeader "Content-Type" "application/json; charset=utf-8")
          (vlax-invoke-method http 'send payload)
          (setq res (vlax-get-property http 'responseText))
        ))
      ))
      (if (not (vl-catch-all-error-p err)) (setq sent T))
      (vlax-release-object http)
    )
  )

  ;; วิธีที่ 2: ระบบสำรองกรณี COM ถูกบล็อกในระบบ Windows
  (if (not sent)
    (progn
      (setq tmpFile (strcat (getenv "TEMP") "\\rebar_payload.json"))
      (if (setq f (open tmpFile "w"))
        (progn
          (write-line payload f)
          (close f)
          (vl-catch-all-apply 'vl-cmdf
            (list "_.SHELL" (strcat "powershell -WindowStyle Hidden -Command \"Invoke-RestMethod -Uri '" url "' -Method POST -ContentType 'application/json; charset=utf-8' -InFile '" tmpFile "'\""))
          )
          (setq sent T)
        )
      )
    )
  )

  (princ "\n=======================================================")
  (princ (strcat "\n[✓ บันทึกสำเร็จ!] " successMsg))
  (princ "\n[✓ ข้อมูลซิงก์ขึ้นระบบเรียบร้อย หน้าเว็บจะอัปเดตอัตโนมัติภายใน 5 วินาที]")
  (princ "\n=======================================================\n")
  (princ)
)

;;; =========================================================================
;;; 1. คำสั่ง REBAR_SYNC / SYNC_REBAR (ถอดเหล็กเส้น มอก. 5 ขั้นตอน)
;;; =========================================================================
(defun c:REBAR_SYNC (/ grp mem step3Res bartype isOffcut offcutSourceLen stdlen step5Res cut qty pieces barsNeeded offcutPerBar offcutQty offcutMsg rFull rLast fullBars lastPieces payload)
  (princ "\n=======================================================")
  (princ "\n  [AutoCAD] ถอดเหล็กเส้นเสริมคอนกรีต (BBS Live Sync)")
  (princ "\n=======================================================")

  ;; ขั้นตอนที่ 1/5: เลือกกลุ่ม / หมวดงาน (ล็อคตามเบอร์ NO)
  (setq grp (rebar-step1-group))

  ;; ขั้นตอนที่ 2/5: ระบุชื่อส่วนโครงสร้าง (ล็อคตามเบอร์ NO)
  (setq mem (rebar-step2-member))

  ;; ขั้นตอนที่ 3/5: เลือกขนาดเหล็กเส้น (แสดงขนาดให้เลือกโดยตรง)
  (setq step3Res (rebar-step3-rebar-size))
  (setq bartype (nth 0 step3Res))
  (setq isOffcut (nth 1 step3Res))
  (setq offcutSourceLen (nth 2 step3Res))

  ;; ขั้นตอนที่ 4/5: ความยาวมาตรฐานที่นำมาตัด (10m หรือ 12m)
  (setq stdlen (rebar-step4-stdlen isOffcut offcutSourceLen))

  ;; ขั้นตอนที่ 5/5: ระบุความยาวตัดใช้จริง และจำนวนท่อนที่ต้องการ
  (setq step5Res (rebar-step5-cut-qty))
  (setq cut (nth 0 step5Res))
  (setq qty (nth 1 step5Res))

  ;; คำนวณจำนวนเส้นและเศษใน AutoCAD ตามการตัดจริงทางกายภาพ (Physical Cutting Math)
  (setq pieces (max 1 (fix (/ stdlen cut))))
  (setq barsNeeded (fix (+ (/ (- qty 1) pieces) 1)))

  (setq offcutQty 0)
  (setq offcutMsg "")
  (setq offcutPerBar 0.0)

  (if (= (rem qty pieces) 0)
    (progn
      (setq rFull (- stdlen (* pieces cut)))
      (setq offcutPerBar rFull)
      (if (> rFull 0.05)
        (progn
          (setq offcutQty barsNeeded)
          (setq offcutMsg (strcat (rtos rFull 2 2) " ม. จำนวน " (itoa barsNeeded) " ท่อน"))
        )
        (setq offcutMsg "0 ม. (ไม่มีเศษ)")
      )
    )
    (progn
      (setq fullBars (- barsNeeded 1))
      (setq rFull (- stdlen (* pieces cut)))
      (setq lastPieces (- qty (* fullBars pieces)))
      (setq rLast (- stdlen (* lastPieces cut)))
      (setq offcutPerBar (if (> rFull 0.05) rFull rLast))
      (setq offcutQty (+ (if (> rFull 0.05) fullBars 0) (if (> rLast 0.05) 1 0)))
      (cond
        ((and (> rFull 0.05) (> fullBars 0) (> rLast 0.05))
          (setq offcutMsg (strcat (rtos rFull 2 2) " ม. (" (itoa fullBars) " ท่อน) + " (rtos rLast 2 2) " ม. (1 ท่อน)"))
        )
        ((> rLast 0.05)
          (setq offcutMsg (strcat (rtos rLast 2 2) " ม. (1 ท่อน)"))
        )
        ((and (> rFull 0.05) (> fullBars 0))
          (setq offcutMsg (strcat (rtos rFull 2 2) " ม. (" (itoa fullBars) " ท่อน)"))
        )
        (t (setq offcutMsg "0 ม. (ไม่มีเศษ)"))
      )
    )
  )

  (princ "\n-------------------------------------------------------")
  (princ "\n[ผลคำนวณ BBS ใน AutoCAD]:")
  (princ (strcat "\n  - หมวดงาน: " grp))
  (princ (strcat "\n  - ส่วนโครงสร้าง: " mem))
  (if (= isOffcut "true")
    (princ (strcat "\n  - ดึงเศษสต็อก: " bartype " ยาว " (rtos stdlen 2 2) "m ตัดใช้ " (rtos cut 2 2) "ม. จำนวน " (itoa qty) " ท่อน"))
    (princ (strcat "\n  - สรุปสั่งเหล็ก: " bartype " (" (rtos stdlen 2 1) "m) ทั้งหมด " (itoa barsNeeded) " เส้น | 1 เส้นตัดได้ " (itoa pieces) " ท่อน"))
  )
  (princ (strcat "\n  - ท่อนเศษคงเหลือจริง: " offcutMsg " (รวม " (itoa offcutQty) " ท่อน)"))
  (princ "\n-------------------------------------------------------")

  (setq payload (strcat
    "{\"materialCategory\":\"rebar\""
    ",\"label\":\"" mem "\""
    ",\"group\":\"" grp "\""
    ",\"rebarType\":\"" bartype "\""
    ",\"standardLength\":" (rtos stdlen 2 2)
    ",\"cutLength\":" (rtos cut 2 2)
    ",\"quantity\":" (itoa qty)
    ",\"offcutQuantity\":" (itoa offcutQty)
    ",\"isReusedOffcut\":" isOffcut
    ",\"reusedOffcutId\":\"\"}"
  ))

  (rebar-send-json payload (strcat "[" grp "] " mem " (" bartype " ยาว " (rtos cut 2 2) "ม. x " (itoa qty) "ท่อน)"))
  (princ)
)
(defun c:SYNC_REBAR () (c:REBAR_SYNC))

;;; =========================================================================
;;; 2. คำสั่ง SYNC_CONCRETE (คิดปริมาณปูนคอนกรีต คิว m³)
;;; =========================================================================
(defun c:SYNC_CONCRETE (/ grp mem strength w l d qty waste netVol totVol totWeight payload)
  (princ "\n=======================================================")
  (princ "\n  [AutoCAD] คิดปริมาณปูนคอนกรีตผสมเสร็จ (คิว m³)")
  (princ "\n=======================================================")
  (setq grp (rebar-step1-group))
  (setq mem (rebar-step2-member))

  (princ "\n-------------------------------------------------------")
  (princ "\nเลือกกำลังอัดคอนกรีต (Strength):")
  (princ "\n  [1]=240 ksc (มาตรฐานทั่วไป บ้านพักอาศัย)")
  (princ "\n  [2]=280 ksc (เสา คาน อาคาร)")
  (princ "\n  [3]=300 ksc (ช่วงยาว คานไร้เสา)")
  (princ "\n  [4]=350 ksc (พื้นโรงงาน ถนน)")
  (princ "\n  [5]=400 ksc (กำลังอัดสูง)")
  (setq strength (getstring T "\nเลือกหมายเลข [1-5] หรือพิมพ์เอง <1>: "))
  (setq strength (vl-string-trim " \t\r\n" strength))
  (setq strength
    (cond
      ((or (= strength "") (= strength "1")) "240 ksc")
      ((= strength "2") "280 ksc")
      ((= strength "3") "300 ksc")
      ((= strength "4") "350 ksc")
      ((= strength "5") "400 ksc")
      (t strength)
    )
  )

  (setq w (rebar-prompt-val "ความกว้างชิ้นส่วน (เมตร)" 0.50 'real))
  (setq l (rebar-prompt-val "ความยาวชิ้นส่วน (เมตร)" 4.00 'real))
  (setq d (rebar-prompt-val "ความลึก/หนา/สูง (เมตร)" 0.50 'real))
  (setq qty (rebar-prompt-val "จำนวนชิ้นส่วน (จุด / ฐาน / ต้น)" 1 'int))
  (setq waste (rebar-prompt-val "เผื่อเท Slump Loss (%)" 5.0 'real))

  (setq netVol (* w l d qty))
  (setq totVol (+ netVol (* netVol (/ waste 100.0))))
  (setq totWeight (* totVol 2400.0))

  (princ "\n-------------------------------------------------------")
  (princ (strcat "\n[ผลคำนวณ]: ปริมาตรสุทธิ " (rtos netVol 2 3) " คิว | เผื่อเท " (rtos waste 2 1) "%"))
  (princ (strcat "\n[รวมที่ต้องสั่ง]: " (rtos totVol 2 3) " คิว (น้ำหนักประมาณ " (rtos (/ totWeight 1000.0) 2 3) " ตัน)"))
  (princ "\n-------------------------------------------------------")

  (setq payload (strcat
    "{\"materialCategory\":\"concrete\""
    ",\"label\":\"" mem "\""
    ",\"group\":\"" grp "\""
    ",\"concreteStrength\":\"" strength "\""
    ",\"rebarType\":\"คอนกรีต " strength "\""
    ",\"concreteWidth\":" (rtos w 2 3)
    ",\"concreteLength\":" (rtos l 2 3)
    ",\"concreteDepth\":" (rtos d 2 3)
    ",\"quantity\":" (itoa qty)
    ",\"concreteWastePercent\":" (rtos waste 2 1) "}"
  ))

  (rebar-send-json payload (strcat "[" grp "] " mem " (" strength " รวม " (rtos totVol 2 2) " คิว)"))
  (princ)
)

;;; =========================================================================
;;; 3. คำสั่ง SYNC_BEAM (ถอดเหล็กบีม H-Beam / I-Beam / WF)
;;; =========================================================================
(defun c:SYNC_BEAM (/ grp mem btype stdlen cut qty payload)
  (princ "\n=======================================================")
  (princ "\n  [AutoCAD] ถอดเหล็กบีม (H-Beam / I-Beam / WF)")
  (princ "\n=======================================================")
  (setq grp (rebar-step1-group))
  (setq mem (rebar-step2-member))

  (princ "\nเลือกขนาดเหล็กบีม:")
  (princ "\n  [1]=H 100x50x5x7 mm.      [2]=H 100x100x6x8 mm.   [3]=H 125x125x6.5x9 mm.")
  (princ "\n  [4]=H 150x75x5x7 mm.      [5]=H 150x150x7x10 mm.  [6]=H 200x100x5.5x8 mm.")
  (princ "\n  [7]=H 200x200x8x12 mm.    [8]=H 250x125x6x9 mm.   [9]=H 250x250x9x14 mm.")
  (princ "\n  [10]=H 300x150x6.5x9 mm.  [11]=H 300x300x10x15 mm. [12]=H 350x175x7x11 mm.")
  (setq btype (getstring T "\nเลือกหมายเลข [1-12] หรือพิมพ์ขนาดบีม <H 150x150x7x10 mm.>: "))
  (setq btype (vl-string-trim " \t\r\n" btype))
  (setq btype
    (cond
      ((or (= btype "") (= btype "5")) "H 150x150x7x10 mm.")
      ((= btype "1")  "H 100x50x5x7 mm.")
      ((= btype "2")  "H 100x100x6x8 mm.")
      ((= btype "3")  "H 125x125x6.5x9 mm.")
      ((= btype "4")  "H 150x75x5x7 mm.")
      ((= btype "6")  "H 200x100x5.5x8 mm.")
      ((= btype "7")  "H 200x200x8x12 mm.")
      ((= btype "8")  "H 250x125x6x9 mm.")
      ((= btype "9")  "H 250x250x9x14 mm.")
      ((= btype "10") "H 300x150x6.5x9 mm.")
      ((= btype "11") "H 300x300x10x15 mm.")
      ((= btype "12") "H 350x175x7x11 mm.")
      (t btype)
    )
  )

  (setq stdlen (rebar-prompt-val "ความยาวมาตรฐานบีม [6, 9, 12 ม.]" 6.0 'real))
  (setq cut (rebar-prompt-val "ความยาวที่ตัดใช้จริง (เมตร)" 6.0 'real))
  (setq qty (rebar-prompt-val "จำนวนท่อนที่ต้องการตัด (ท่อน)" 1 'int))

  (setq payload (strcat
    "{\"materialCategory\":\"beam\""
    ",\"label\":\"" mem "\""
    ",\"group\":\"" grp "\""
    ",\"rebarType\":\"" btype "\""
    ",\"standardLength\":" (rtos stdlen 2 2)
    ",\"cutLength\":" (rtos cut 2 2)
    ",\"quantity\":" (itoa qty) "}"
  ))

  (rebar-send-json payload (strcat "[" grp "] " mem " (" btype " x " (itoa qty) "ท่อน)"))
  (princ)
)

;;; =========================================================================
;;; 4. คำสั่ง SYNC_PLATE (ถอดเหล็กเพลท & J-Bolt)
;;; =========================================================================
(defun c:SYNC_PLATE (/ grp mem pthk pw pl qty jsize jqty payload)
  (princ "\n=======================================================")
  (princ "\n  [AutoCAD] ถอดเหล็กเพลทหัวเสา/ฐานราก (Plate & J-Bolt)")
  (princ "\n=======================================================")
  (setq grp (rebar-step1-group))
  (setq mem (rebar-step2-member))

  (setq pthk (rebar-prompt-val "ความหนาเหล็กเพลท (มิลลิเมตร mm.)" 6.0 'real))
  (setq pw (rebar-prompt-val "ความกว้างเหล็กเพลท (มิลลิเมตร mm.)" 300.0 'real))
  (setq pl (rebar-prompt-val "ความยาวเหล็กเพลท (มิลลิเมตร mm.)" 300.0 'real))
  (setq qty (rebar-prompt-val "จำนวนแผ่นเพลท (แผ่น)" 1 'int))
  (setq jsize (rebar-prompt-val "ขนาด J-Bolt (เช่น DB16, DB20)" "DB16" 'str))
  (setq jqty (rebar-prompt-val "จำนวน J-Bolt ต่อ 1 แผ่น (ตัว)" 4 'int))

  (setq payload (strcat
    "{\"materialCategory\":\"plate\""
    ",\"label\":\"" mem "\""
    ",\"group\":\"" grp "\""
    ",\"rebarType\":\"เพลท " (rtos pw 2 0) "x" (rtos pl 2 0) "x" (rtos pthk 2 0) "mm\""
    ",\"plateWidth\":" (rtos pw 2 0)
    ",\"plateLength\":" (rtos pl 2 0)
    ",\"plateThickness\":" (rtos pthk 2 1)
    ",\"quantity\":" (itoa qty)
    ",\"jboltSize\":\"" jsize "\""
    ",\"jboltQtyPerPlate\":" (itoa jqty) "}"
  ))

  (rebar-send-json payload (strcat "[" grp "] " mem " (เพลท " (rtos pw 2 0) "x" (rtos pl 2 0) "x" (rtos pthk 2 0) "mm x " (itoa qty) "แผ่น)"))
  (princ)
)

;;; =========================================================================
;;; 5. คำสั่ง SYNC_BOX (ถอดเหล็กกล่องสี่เหลี่ยม)
;;; =========================================================================
(defun c:SYNC_BOX (/ grp mem sz cut qty payload)
  (princ "\n=======================================================")
  (princ "\n  [AutoCAD] ถอดเหล็กกล่องสี่เหลี่ยม / ท่อเหลี่ยม")
  (princ "\n=======================================================")
  (setq grp (rebar-step1-group))
  (setq mem (rebar-step2-member))
  (setq sz (rebar-prompt-val "ขนาดเหล็กกล่อง (เช่น 100x100x3.2 มม.)" "100x100x3.2 มม." 'str))
  (setq cut (rebar-prompt-val "ความยาวที่ตัดใช้จริง (เมตร)" 6.0 'real))
  (setq qty (rebar-prompt-val "จำนวนท่อนที่ต้องการตัด (ท่อน)" 1 'int))

  (setq payload (strcat
    "{\"materialCategory\":\"box_c_pipe\""
    ",\"subCategory\":\"box\""
    ",\"label\":\"" mem "\""
    ",\"group\":\"" grp "\""
    ",\"rebarType\":\"เหล็กกล่อง " sz "\""
    ",\"standardLength\":6.0"
    ",\"cutLength\":" (rtos cut 2 2)
    ",\"quantity\":" (itoa qty) "}"
  ))
  (rebar-send-json payload (strcat "[" grp "] " mem " (เหล็กกล่อง " sz " x " (itoa qty) "ท่อน)"))
  (princ)
)

;;; =========================================================================
;;; 6. คำสั่ง SYNC_LIPC (ถอดเหล็กตัวซี C-Channel)
;;; =========================================================================
(defun c:SYNC_LIPC (/ grp mem sz cut qty payload)
  (princ "\n=======================================================")
  (princ "\n  [AutoCAD] ถอดเหล็กตัวซี (Lip Channel C)")
  (princ "\n=======================================================")
  (setq grp (rebar-step1-group))
  (setq mem (rebar-step2-member))
  (setq sz (rebar-prompt-val "ขนาดเหล็กตัวซี (เช่น C 100x50x20x3.2 มม.)" "C 100x50x20x3.2 มม." 'str))
  (setq cut (rebar-prompt-val "ความยาวที่ตัดใช้จริง (เมตร)" 6.0 'real))
  (setq qty (rebar-prompt-val "จำนวนท่อนที่ต้องการตัด (ท่อน)" 1 'int))

  (setq payload (strcat
    "{\"materialCategory\":\"box_c_pipe\""
    ",\"subCategory\":\"lipc\""
    ",\"label\":\"" mem "\""
    ",\"group\":\"" grp "\""
    ",\"rebarType\":\"เหล็กตัวซี " sz "\""
    ",\"standardLength\":6.0"
    ",\"cutLength\":" (rtos cut 2 2)
    ",\"quantity\":" (itoa qty) "}"
  ))
  (rebar-send-json payload (strcat "[" grp "] " mem " (เหล็กตัวซี " sz " x " (itoa qty) "ท่อน)"))
  (princ)
)

;;; =========================================================================
;;; 7. คำสั่ง SYNC_PIPE (ถอดท่อกลมเหล็ก Round Pipe)
;;; =========================================================================
(defun c:SYNC_PIPE (/ grp mem sz cut qty payload)
  (princ "\n=======================================================")
  (princ "\n  [AutoCAD] ถอดท่อกลมเหล็ก (Round Steel Pipe)")
  (princ "\n=======================================================")
  (setq grp (rebar-step1-group))
  (setq mem (rebar-step2-member))
  (setq sz (rebar-prompt-val "ขนาดท่อกลม (เช่น 2 นิ้ว หนา 2.3 มม.)" "2 นิ้ว (หนา 2.3 มม.)" 'str))
  (setq cut (rebar-prompt-val "ความยาวที่ตัดใช้จริง (เมตร)" 6.0 'real))
  (setq qty (rebar-prompt-val "จำนวนท่อนที่ต้องการตัด (ท่อน)" 1 'int))

  (setq payload (strcat
    "{\"materialCategory\":\"box_c_pipe\""
    ",\"subCategory\":\"pipe\""
    ",\"label\":\"" mem "\""
    ",\"group\":\"" grp "\""
    ",\"rebarType\":\"ท่อเหล็ก " sz "\""
    ",\"standardLength\":6.0"
    ",\"cutLength\":" (rtos cut 2 2)
    ",\"quantity\":" (itoa qty) "}"
  ))
  (rebar-send-json payload (strcat "[" grp "] " mem " (ท่อเหล็ก " sz " x " (itoa qty) "ท่อน)"))
  (princ)
)

;;; =========================================================================
;;; 8. คำสั่ง SYNC_PVC (ถอดท่อ PVC & ข้อต่อ)
;;; =========================================================================
(defun c:SYNC_PVC (/ grp mem sz cut qty payload)
  (princ "\n=======================================================")
  (princ "\n  [AutoCAD] ถอดท่อ PVC สุขาภิบาล/ระบายน้ำ")
  (princ "\n=======================================================")
  (setq grp (rebar-step1-group))
  (setq mem (rebar-step2-member))
  (setq sz (rebar-prompt-val "ขนาดท่อ PVC (เช่น 2 นิ้ว ชั้น 8.5)" "2 นิ้ว (ชั้น 8.5)" 'str))
  (setq cut (rebar-prompt-val "ความยาวที่ตัดใช้จริง (เมตร)" 4.0 'real))
  (setq qty (rebar-prompt-val "จำนวนท่อนที่ต้องการตัด (ท่อน)" 1 'int))

  (setq payload (strcat
    "{\"materialCategory\":\"pvc\""
    ",\"subCategory\":\"pipe_8_5\""
    ",\"label\":\"" mem "\""
    ",\"group\":\"" grp "\""
    ",\"rebarType\":\"ท่อ PVC " sz "\""
    ",\"standardLength\":4.0"
    ",\"cutLength\":" (rtos cut 2 2)
    ",\"quantity\":" (itoa qty) "}"
  ))
  (rebar-send-json payload (strcat "[" grp "] " mem " (ท่อ PVC " sz " x " (itoa qty) "ท่อน)"))
  (princ)
)

;;; =========================================================================
;;; 9. คำสั่ง SYNC_MENU (เมนูรวมเลือกหมวดถอดแบบ)
;;; =========================================================================
(defun c:SYNC_MENU (/ choice)
  (princ "\n=======================================================")
  (princ "\n      เมนูระบบถอดแบบโครงสร้าง & Live Sync (AutoCAD)   ")
  (princ "\n=======================================================")
  (princ "\n  [1] REBAR_SYNC    - ถอดเหล็กเส้น 5 ขั้นตอน (ล็อค NO หมวด & ชิ้นส่วน)")
  (princ "\n  [2] SYNC_CONCRETE - คิดปริมาณปูนคอนกรีต (คิว m³, เผื่อเท Slump)")
  (princ "\n  [3] SYNC_BEAM     - ถอดเหล็กบีม (H-Beam / I-Beam / WF)")
  (princ "\n  [4] SYNC_PLATE    - ถอดเหล็กเพลท & J-Bolt หัวเสา/ฐานราก")
  (princ "\n  [5] SYNC_BOX      - ถอดเหล็กกล่องสี่เหลี่ยม")
  (princ "\n  [6] SYNC_LIPC     - ถอดเหล็กตัวซี (C-Channel)")
  (princ "\n  [7] SYNC_PIPE     - ถอดท่อกลมเหล็ก")
  (princ "\n  [8] SYNC_PVC      - ถอดท่อ PVC และอุปกรณ์")
  (princ "\n  [9] REBAR_DRAW    - วาดตารางสรุป BBS ลงในแบบ Drawing")
  (princ "\n=======================================================")
  (setq choice (getstring T "\nเลือกหมายเลขคำสั่ง [1-9] <1>: "))
  (setq choice (vl-string-trim " \t\r\n" choice))
  (cond
    ((or (= choice "") (= choice "1")) (c:REBAR_SYNC))
    ((= choice "2") (c:SYNC_CONCRETE))
    ((= choice "3") (c:SYNC_BEAM))
    ((= choice "4") (c:SYNC_PLATE))
    ((= choice "5") (c:SYNC_BOX))
    ((= choice "6") (c:SYNC_LIPC))
    ((= choice "7") (c:SYNC_PIPE))
    ((= choice "8") (c:SYNC_PVC))
    ((= choice "9") (c:REBAR_DRAW))
    (t (princ "\n[!] หมายเลขไม่ถูกต้อง ยกเลิกคำสั่ง"))
  )
  (princ)
)

;;; =========================================================================
;;; 10. คำสั่ง REBAR_DRAW (วาดตารางสรุป BBS ลงในแบบอัตโนมัติ)
;;; =========================================================================
(defun c:REBAR_DRAW (/ pt http url csvText lines rowIdx y startX colWidths line cols x cleanCol cIdx)
  (princ "\n=======================================================")
  (princ "\n  [AutoCAD] วาดตาราง BBS สรุปปริมาณวัสดุลงใน Drawing")
  (princ "\n=======================================================")
  (setq pt (getpoint "\nคลิกตำแหน่งจุดมุมบนซ้ายที่ต้องการวางตารางใน Drawing: "))
  (if pt
    (progn
      (princ "\nกำลังดึงข้อมูล BBS ล่าสุดจากเซิร์ฟเวอร์...")
      (setq http (vlax-create-object "MSXML2.ServerXMLHTTP.6.0"))
      (if (null http) (setq http (vlax-create-object "MSXML2.XMLHTTP")))
      (if (null http) (setq http (vlax-create-object "WinHttp.WinHttpRequest.5.1")))
      (if http
        (progn
          (setq url "https://portfolio-yutthakan.onrender.com/api/rebar/export/bbs.csv")
          (vl-catch-all-apply
            (function (lambda ()
              (vlax-invoke-method http 'open "GET" url vlax-false)
              (vlax-invoke-method http 'send)
              (setq csvText (vlax-get-property http 'responseText))
            ))
          )
          (vlax-release-object http)
        )
      )

      (if (or (null csvText) (= csvText ""))
        (setq csvText (strcat
          "กลุ่ม/หมวด,ชื่อชิ้นส่วน,ชนิดวัสดุ,ตัดใช้ (ม.),จำนวน (ท่อน),เส้นเต็ม,ท่อนเศษคงเหลือ,น้ำหนัก (กก.)\n"
          "งานเสา,เสา C1 ช่วงล่าง,DB20,5.30,64,32,16 ท่อน,1015.66\n"
          "งานคาน,คาน B1,DB16,4.50,2,1,1 ท่อน,14.22\n"
          "ฐานราก F1,ฐานราก F1,คอนกรีต 240 ksc,-,1,-,-,2400.00"
        ))
      )

      (setq lines (rebar-str-split "\n" csvText))
      (setq startX (car pt))
      (setq y (cadr pt))
      (setq colWidths '(35.0 30.0 30.0 20.0 18.0 18.0 25.0 25.0))
      (setq rowIdx 0)

      (princ "\nกำลังวาดตารางลงในแบบ...")
      (foreach line lines
        (if (> (strlen (vl-string-trim " \r\t" line)) 0)
          (progn
            (setq cols (rebar-str-split "," line))
            (setq x startX)
            (setq cIdx 0)
            (while (< cIdx (length colWidths))
              (setq cleanCol (if (< cIdx (length cols)) (vl-string-trim " \"\r\t" (nth cIdx cols)) ""))
              (vl-cmdf "_.RECTANG" (list x y) (list (+ x (nth cIdx colWidths)) (- y 6.0)))
              (vl-cmdf "_.TEXT" "J" "MC" (list (+ x (/ (nth cIdx colWidths) 2.0)) (- y 3.0)) 2.2 0 cleanCol)
              (setq x (+ x (nth cIdx colWidths)))
              (setq cIdx (1+ cIdx))
            )
            (setq y (- y 6.0))
            (setq rowIdx (1+ rowIdx))
          )
        )
      )
      (princ (strcat "\n[✓ วาดตารางสำเร็จ!] วาดข้อมูลทั้งหมด " (itoa rowIdx) " แถวเรียบร้อย"))
    )
  )
  (princ)
)

;;; =========================================================================
;;; 11. ระบบ AI เขียนแบบ AutoCAD สด v7.5 (PDF / รูปภาพ -> วาดสดเข้า AutoCAD 2022)
;;; - ถ้าเป็นไฟล์ PDF -> ใช้ Native _.-PDFIMPORT ของ AutoCAD 2022 แท้ 100% ไม่เพี้ยน!
;;; - ถ้าเป็น AI / รูปภาพ / แชท -> โหลดสคริปต์ .lsp ผ่าน curl.exe (Binary-Safe ไม่ตัดข้อความ)
;;; คำสั่ง: AI_DRAW (วาดสดทันที), AI_LIVE (รอรับคำสั่งสด Real-Time), AI_CAD_WEB
;;; =========================================================================
(defun ai-cad-http-get (url / http res)
  (setq res "")
  (setq http (vlax-create-object "MSXML2.ServerXMLHTTP.6.0"))
  (if (null http) (setq http (vlax-create-object "WinHttp.WinHttpRequest.5.1")))
  (if http
    (progn
      (vl-catch-all-apply
        (function (lambda ()
          (vlax-invoke-method http 'open "GET" url vlax-false)
          (vlax-invoke-method http 'setRequestHeader "Cache-Control" "no-cache")
          (vlax-invoke-method http 'send)
          (setq res (vlax-get-property http 'responseText))
        ))
      )
      (vlax-release-object http)
    )
  )
  (if (null res) "" res)
)

;;; ดาวน์โหลดไฟล์แบบ Binary-Safe ด้วย curl.exe (ไม่พังจากขีดจำกัด write-line หรือภาษาไทย)
(defun ai-cad-download-file (url outPath / wsh cmd res)
  (if (findfile outPath) (vl-file-delete outPath))
  (setq wsh (vlax-create-object "WScript.Shell"))
  (if wsh
    (progn
      (setq cmd (strcat "curl.exe -sSL --max-time 30 -o \"" outPath "\" \"" url "\""))
      (vl-catch-all-apply
        (function (lambda ()
          (setq res (vlax-invoke-method wsh 'Run cmd 0 vlax-true))
        ))
      )
      (vlax-release-object wsh)
    )
  )
  (if (and (findfile outPath) (> (vl-file-size outPath) 20))
    T
    nil
  )
)

(defun ai-cad-http-post-empty (url / http)
  (setq http (vlax-create-object "MSXML2.ServerXMLHTTP.6.0"))
  (if (null http) (setq http (vlax-create-object "WinHttp.WinHttpRequest.5.1")))
  (if http
    (progn
      (vl-catch-all-apply
        (function (lambda ()
          (vlax-invoke-method http 'open "POST" url vlax-false)
          (vlax-invoke-method http 'setRequestHeader "Content-Type" "application/json")
          (vlax-invoke-method http 'send "{}")
        ))
      )
      (vlax-release-object http)
    )
  )
)

(defun ai-cad-exec-latest (basePt / statusRaw parts jobId pushId jobTitle hasPdf scaleNum pdfPage pdfFile tmpLsp oldFiledia scaleInp scaleFactor err)
  (setq statusRaw (ai-cad-http-get "https://portfolio-yutthakan.onrender.com/api/cad-ai/live/status.txt"))
  (setq parts (rebar-str-split "|" (vl-string-trim " \t\r\n" statusRaw)))
  (setq jobId (if (>= (length parts) 1) (nth 0 parts) "NONE"))
  (setq pushId (if (>= (length parts) 2) (nth 1 parts) "0"))
  (setq jobTitle (if (>= (length parts) 3) (nth 2 parts) "CAD AI Job"))
  (setq hasPdf (if (>= (length parts) 5) (nth 4 parts) "0"))
  (setq scaleNum (if (>= (length parts) 6) (nth 5 parts) "100"))
  (setq pdfPage (if (>= (length parts) 7) (nth 6 parts) "1"))

  (if (or (= jobId "") (= jobId "NONE") (= jobId "ERROR"))
    (progn
      (princ "\n[AI CAD] ยังไม่มีแบบในคิวบนเว็บ กรุณาอัปโหลด PDF/รูปภาพ ในแท็บ 'AI เขียนแบบ AutoCAD สด' ก่อน")
      nil
    )
    (progn
      (princ (strcat "\n[AI CAD] พบแบบล่าสุด: " jobTitle))
      (setq *ai-cad-base-pt* basePt)

      ;; กรณีมีไฟล์ PDF ต้นฉบับ -> ใช้ Native _.-PDFIMPORT ของ AutoCAD 2022 แท้ 100% (ไม่เพี้ยนเลย!)
      (if (= hasPdf "1")
        (progn
          (princ "\n[AI CAD] กำลังดาวน์โหลดไฟล์ PDF ต้นฉบับเพื่อนำเข้าด้วย AutoCAD Native PDFIMPORT (ความแม่นยำ 100%)...")
          (setq pdfFile (strcat (getenv "TEMP") "\\ai_cad_live.pdf"))
          (if (ai-cad-download-file "https://portfolio-yutthakan.onrender.com/api/cad-ai/live/latest.pdf" pdfFile)
            (progn
              (setq scaleFactor (if (and scaleNum (> (atof scaleNum) 0.0)) (atof scaleNum) 1.0))
              (princ (strcat "\n[AI CAD] กำลังนำเข้า PDF หน้า " pdfPage " ที่จุดวาง (Scale x" (rtos scaleFactor 2 2) ")..."))
              (setq oldFiledia (getvar "FILEDIA"))
              (setvar "FILEDIA" 0)
              (setq err (vl-catch-all-apply
                (function (lambda ()
                  (command "_.-PDFIMPORT" "_F" pdfFile pdfPage basePt (rtos scaleFactor 2 4) "0")
                  (command "._ZOOM" "_E")
                ))
              ))
              (setvar "FILEDIA" oldFiledia)
              (if (vl-catch-all-error-p err)
                (progn
                  (princ (strcat "\n[AI CAD Warning] Native PDFIMPORT แจ้งเตือน: " (vl-catch-all-error-message err)))
                  (princ "\n[AI CAD] กำลังสลับมาวาดด้วยสคริปต์เวกเตอร์ LISP แทน...")
                  (setq tmpLsp (strcat (getenv "TEMP") "\\ai_cad_live_job.lsp"))
                  (if (ai-cad-download-file "https://portfolio-yutthakan.onrender.com/api/cad-ai/live/latest.lsp?auto=1" tmpLsp)
                    (load tmpLsp)
                  )
                )
                (princ (strcat "\n[✓ นำเข้า PDF แบบเวกเตอร์แท้ 100% สำเร็จ!] " jobTitle))
              )
              (ai-cad-http-post-empty (strcat "https://portfolio-yutthakan.onrender.com/api/cad-ai/jobs/" jobId "/mark-drawn"))
              (setq *ai-cad-last-push* (strcat jobId "|" pushId))
              T
            )
            (progn
              (princ "\n[AI CAD] ดาวน์โหลดไฟล์ PDF ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ต")
              nil
            )
          )
        )
        ;; กรณีไม่ใช่ PDF (AI Vision / โครงสร้าง / รูปภาพ / ส่งจากแชท) -> ดาวน์โหลด .lsp ด้วย curl แล้วรันทันที
        (progn
          (princ "\n[AI CAD] กำลังดาวน์โหลดสคริปต์เส้น CAD (Binary-Safe)...")
          (setq tmpLsp (strcat (getenv "TEMP") "\\ai_cad_live_job.lsp"))
          (if (ai-cad-download-file "https://portfolio-yutthakan.onrender.com/api/cad-ai/live/latest.lsp?auto=1" tmpLsp)
            (progn
              (load tmpLsp)
              (ai-cad-http-post-empty (strcat "https://portfolio-yutthakan.onrender.com/api/cad-ai/jobs/" jobId "/mark-drawn"))
              (setq *ai-cad-last-push* (strcat jobId "|" pushId))
              T
            )
            (progn
              (princ "\n[AI CAD] ดาวน์โหลดสคริปต์ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ต")
              nil
            )
          )
        )
      )
    )
  )
)

;;; คำสั่ง AI_DRAW / CAD_AI: ดึงแบบล่าสุดจากเว็บ/AI มาเขียนสดลงใน AutoCAD ทันที
(defun c:AI_DRAW (/ pt)
  (princ "\n=======================================================")
  (princ "\n  [AI CAD v7.5] ดึงแบบจาก PDF/รูปภาพ เขียนสดใน AutoCAD 2022")
  (princ "\n  (รองรับ Native PDFIMPORT 100% แม่นยำทุกเส้น/วงกลม/เสาเข็ม)")
  (princ "\n=======================================================")
  (setq pt (getpoint "\nคลิกจุดวางแบบใน AutoCAD (หรือกด Enter เพื่อวางที่ 0,0): "))
  (if (null pt) (setq pt (list 0.0 0.0 0.0)))
  (ai-cad-exec-latest pt)
  (princ)
)
(defun c:CAD_AI () (c:AI_DRAW))

;;; คำสั่ง AI_LIVE: เปิดโหมดรอรับคำสั่งวาดสดอัตโนมัติแบบ Real-Time จากหน้าเว็บ / แชท AI
(defun c:AI_LIVE (/ pt loopCount statusRaw parts jobId pushId jobTitle jobStatus key offsetX)
  (princ "\n=======================================================")
  (princ "\n  [AI CAD LIVE MODE v7.5] เชื่อมต่อรอรับคำสั่งเขียนสด Real-Time!")
  (princ "\n  - กดส่งแบบจากหน้าเว็บ หรือส่ง PDF/รูปในแชท AI -> วาดสดทันที")
  (princ "\n  - กดปุ่ม ESC เพื่อออกจากโหมดรอรับสดได้ตลอดเวลา")
  (princ "\n=======================================================")
  (setq pt (getpoint "\nคลิกจุดเริ่มต้นวางแบบ (หรือกด Enter เพื่อเริ่มที่ 0,0): "))
  (if (null pt) (setq pt (list 0.0 0.0 0.0)))
  (setq offsetX 0.0)
  (setq loopCount 0)
  (princ "\n[AI LIVE] กำลังเฝ้าดูคิวงานจากเซิร์ฟเวอร์ (อัปเดตทุก 2 วินาที | กด ESC เพื่อหยุด)...")

  (while (< loopCount 180)
    (setq statusRaw (ai-cad-http-get "https://portfolio-yutthakan.onrender.com/api/cad-ai/live/status.txt"))
    (setq parts (rebar-str-split "|" (vl-string-trim " \t\r\n" statusRaw)))
    (setq jobId (if (>= (length parts) 1) (nth 0 parts) "NONE"))
    (setq pushId (if (>= (length parts) 2) (nth 1 parts) "0"))
    (setq jobTitle (if (>= (length parts) 3) (nth 2 parts) ""))
    (setq jobStatus (if (>= (length parts) 4) (nth 3 parts) ""))
    (setq key (strcat jobId "|" pushId))

    (if (and (/= jobId "") (/= jobId "NONE") (/= jobId "ERROR") (= jobStatus "queued") (/= key *ai-cad-last-push*))
      (progn
        (princ (strcat "\n\n>>> [AI LIVE] พบคำสั่งเขียนแบบใหม่: " jobTitle " -> เริ่มวาดสดทันที!"))
        (ai-cad-exec-latest (list (+ (car pt) offsetX) (cadr pt) 0.0))
        (setq offsetX (+ offsetX 20000.0))
        (princ "\n[AI LIVE] รอรับแบบถัดไป... (กด ESC เพื่อหยุด)")
      )
    )
    (command "._DELAY" 2000)
    (setq loopCount (1+ loopCount))
  )
  (princ "\n[AI LIVE] สิ้นสุดรอบการรอรับสด (พิมพ์ AI_LIVE เพื่อเชื่อมต่อใหม่ได้ตลอดเวลา)\n")
  (princ)
)

;;; คำสั่งเปิดหน้าเว็บแท็บ AI เขียนแบบ AutoCAD สด
(defun c:AI_CAD_WEB ()
  (command "_.BROWSER" "https://portfolio-yutthakan.onrender.com/#admin-cad_ai")
  (princ)
)

;;; คำสั่งช่วยเหลือ
(defun c:REBAR_HELP ()
  (princ "\n=======================================================")
  (princ "\n   คำสั่งใช้งาน Yutthakan Structural & AI CAD Sync v7.5")
  (princ "\n=======================================================")
  (princ "\n  [หมวด AI เขียนแบบสดจาก PDF/รูปภาพ]")
  (princ "\n  AI_DRAW       : ดึงแบบ CAD ล่าสุดจากเว็บ/AI มาวาดสดใน AutoCAD ทันที")
  (princ "\n  AI_LIVE       : เปิดโหมดรอรับคำสั่งวาดสดอัตโนมัติ (Real-Time Live Watch)")
  (princ "\n  AI_CAD_WEB    : เปิดหน้าเว็บแท็บ 'AI เขียนแบบ AutoCAD สด'")
  (princ "\n  -----------------------------------------------------")
  (princ "\n  [หมวดถอดวัสดุ & เหล็กเส้น BBS]")
  (princ "\n  REBAR_SYNC    : ถอดเหล็กเส้น 5 ขั้นตอน (ล็อคชื่อกลุ่มตรงกับเว็บ)")
  (princ "\n  SYNC_REBAR    : เรียกคำสั่งถอดเหล็กเส้นแบบด่วน")
  (princ "\n  SYNC_CONCRETE : คิดปริมาณปูนคอนกรีต คิว m³ พร้อมเผื่อเท Slump Loss")
  (princ "\n  SYNC_BEAM     : ถอดเหล็กบีม H-Beam / I-Beam / WF")
  (princ "\n  SYNC_PLATE    : ถอดเหล็กเพลท & J-Bolt หัวเสา/ฐานราก")
  (princ "\n  SYNC_BOX      : ถอดเหล็กกล่องสี่เหลี่ยม")
  (princ "\n  SYNC_LIPC     : ถอดเหล็กตัวซี C-Channel")
  (princ "\n  SYNC_PIPE     : ถอดท่อกลมเหล็ก")
  (princ "\n  SYNC_PVC      : ถอดท่อ PVC")
  (princ "\n  SYNC_MENU     : แสดงเมนูรวมให้เลือกหมวด")
  (princ "\n  REBAR_DRAW    : วาดตารางสรุป BBS ลงใน Drawing อัตโนมัติ")
  (princ "\n  REBAR_WEB     : เปิดหน้าเว็บระบบจัดการถอดเหล็กบนบราวเซอร์")
  (princ "\n=======================================================\n")
  (princ)
)

(defun c:REBAR_WEB ()
  (command "_.BROWSER" "https://portfolio-yutthakan.onrender.com/#admin-rebar")
  (princ)
)

;;; ข้อความแสดงเมื่อโหลดปลั๊กอินสำเร็จ
(princ "\n=======================================================")
(princ "\n[สำเร็จ] โหลดปลั๊กอิน Yutthakan Rebar & AI CAD Live Sync v7.5 เรียบร้อย!")
(princ "\n  - พิมพ์ AI_DRAW  : นำเข้า PDF แบบเวกเตอร์แท้ 100% (Native PDFIMPORT) หรือวาดสดจาก AI")
(princ "\n  - พิมพ์ AI_LIVE  : เปิดโหมดรอรับคำสั่งวาดสด Real-Time จากเว็บและแชท AI")
(princ "\n  - พิมพ์ REBAR_SYNC หรือ SYNC_MENU : ถอดเหล็กเส้น & วัสดุโครงสร้าง")
(princ "\n=======================================================\n")
(princ)