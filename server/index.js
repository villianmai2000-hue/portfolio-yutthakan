import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { DataService, connectDB, DEFAULT_OWNER } from './db.js';
import { buildBbsWorkbookBuffer, buildOffcutsWorkbookBuffer } from './excelExporter.js';
import { buildEccentricPileWorkbookBuffer } from './eccentricPileExcel.js';
import { buildEccentricPileDxf, buildEccentricPileLsp } from './eccentricPileCad.js';
import {
  DEFAULT_CAD_LAYERS,
  extractVectorsFromPdfBase64,
  extractVectorsFromPdfBuffer,
  extractEmbeddedImageFromPdfBuffer,
  analyzeWithGeminiVision,
  generateParametricCad,
  sanitizeCadDrawing,
  generateDxf,
  generateAutoLisp,
  generateAutoCadScript
} from './cadAiEngine.js';
import { loginHandler, requestOtpHandler, verifyOtpAndResetHandler, requireAdmin } from './auth.js';
import jwt from 'jsonwebtoken';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const getJwtSecret = () => process.env.JWT_SECRET || 'yutthakan_secret_key_portfolio_2026_mai';

app.set('trust proxy', 1);
app.use(cors());
// รองรับ Payload ขนาด 20MB สำหรับภาพ WebP บีบอัด
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// บีบอัด JSON ด้วย Gzip อัตโนมัติ (ลด Bandwidth 75-85% บน Render / Local; บน Vercel Edge บีบอัดให้อัตโนมัติอยู่แล้ว)
if (!process.env.VERCEL) {
  app.use((req, res, next) => {
    const acceptEnc = String(req.headers['accept-encoding'] || '');
    if (!acceptEnc.includes('gzip')) return next();
    const origJson = res.json.bind(res);
    res.json = (body) => {
      try {
        const jsonStr = JSON.stringify(body);
        if (jsonStr && jsonStr.length > 1024) {
          const gz = zlib.gzipSync(Buffer.from(jsonStr, 'utf8'));
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Content-Encoding', 'gzip');
          res.setHeader('Vary', 'Accept-Encoding');
          return res.send(gz);
        }
      } catch {}
      return origJson(body);
    };
    next();
  });
}

// Helper ตรวจสอบ Admin แบบ Optional (สำหรับ API ที่ดูได้ทั้งผู้เข้าชมและแอดมิน)
function isOptionalAdmin(req) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, getJwtSecret());
    return decoded && decoded.role === 'admin';
  } catch (e) {
    return false;
  }
}

// Health Check
app.get('/api/health', async (req, res) => {
  const status = await DataService.getDBStatus();
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: status.mode
  });
});

// Authentication Routes
app.post('/api/auth/login', loginHandler);
app.get('/api/auth/me', requireAdmin, (req, res) => {
  res.json({ authenticated: true, user: req.user });
});
app.post('/api/auth/otp/request', requestOtpHandler);
app.post('/api/auth/otp/verify', verifyOtpAndResetHandler);

// Profile & Personal Information
app.get('/api/profile', async (req, res) => {
  try {
    const profile = await DataService.getProfile();
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/profile', requireAdmin, async (req, res) => {
  try {
    const updated = await DataService.updateProfile(req.body);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Categories Management
app.get('/api/categories', async (req, res) => {
  try {
    const categories = await DataService.getCategories();
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/categories', requireAdmin, async (req, res) => {
  try {
    const { category } = req.body;
    if (!category || !category.trim()) {
      return res.status(400).json({ error: 'กรุณาระบุชื่อหมวดหมู่' });
    }
    const categories = await DataService.addCategory(category.trim());
    res.status(201).json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/categories/:name', requireAdmin, async (req, res) => {
  try {
    const categories = await DataService.deleteCategory(decodeURIComponent(req.params.name));
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Projects Showcase
app.get('/api/projects', async (req, res) => {
  try {
    const projects = await DataService.getProjects();
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/projects/:id', async (req, res) => {
  try {
    const project = await DataService.getProjectById(req.params.id);
    if (!project) return res.status(404).json({ error: 'ไม่พบผลงานนี้' });
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects', requireAdmin, async (req, res) => {
  try {
    const project = await DataService.createProject(req.body);
    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/projects/:id', requireAdmin, async (req, res) => {
  try {
    const project = await DataService.updateProject(req.params.id, req.body);
    if (!project) return res.status(404).json({ error: 'ไม่พบผลงานนี้' });
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/projects/:id', requireAdmin, async (req, res) => {
  try {
    await DataService.deleteProject(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Contact & Messages (Client Inquiries)
app.get('/api/contact', requireAdmin, async (req, res) => {
  try {
    const messages = await DataService.getMessages();
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/contact', async (req, res) => {
  try {
    const { name, phone, message } = req.body;
    if (!name || (!phone && !req.body.lineId && !req.body.email)) {
      return res.status(400).json({ error: 'กรุณากรอกชื่อและช่องทางติดต่อ (เบอร์โทร, LINE หรืออีเมล)' });
    }
    const newMessage = await DataService.createMessage(req.body);
    res.status(201).json({
      success: true,
      message: 'ส่งข้อความติดต่อเรียบร้อยแล้ว คุณยุทธการจะติดต่อกลับโดยเร็วที่สุดครับ',
      data: newMessage
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/contact/:id', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    await DataService.updateMessageStatus(req.params.id, status);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/contact/:id', requireAdmin, async (req, res) => {
  try {
    await DataService.deleteMessage(req.params.id);
    res.json({ success: true, message: 'ลบข้อความจ้างงานเรียบร้อย' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Private Vault (คลังข้อมูลส่วนตัว / PIN ล็อกแยก 0966390496) ---
app.post('/api/vault/verify-pin', requireAdmin, async (req, res) => {
  try {
    const { pin } = req.body || {};
    if (!pin) return res.status(400).json({ error: 'กรุณากรอกรหัส PIN', code: 'EMPTY_PIN' });
    const result = await DataService.verifyVaultPin(pin);
    if (!result.success) {
      return res.status(401).json({ error: 'รหัส PIN ไม่ถูกต้อง', code: 'INVALID_PIN' });
    }
    const items = await DataService.getVaultItems();
    res.json({ success: true, items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vault/set-pin', requireAdmin, async (req, res) => {
  try {
    const { newPin } = req.body;
    if (!newPin || newPin.trim().length < 4) {
      return res.status(400).json({ error: 'รหัส PIN ต้องมีความยาวอย่างน้อย 4 ตัวอักษร/ตัวเลข' });
    }
    await DataService.setVaultPin(newPin);
    res.json({ success: true, message: 'ตั้งรหัส PIN ใหม่เรียบร้อยแล้ว' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/vault/items', requireAdmin, async (req, res) => {
  try {
    const items = await DataService.getVaultItems();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vault/items', requireAdmin, async (req, res) => {
  try {
    const item = await DataService.addVaultItem(req.body);
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/vault/items/:id', requireAdmin, async (req, res) => {
  try {
    await DataService.deleteVaultItem(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Site Logs & Construction Inspection (ระบบลงงาน & ตรวจงานก่อสร้าง) ---
app.get('/api/site-logs', async (req, res) => {
  try {
    const isAdmin = isOptionalAdmin(req);
    const logs = await DataService.getSiteLogs(isAdmin);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/site-logs', requireAdmin, async (req, res) => {
  try {
    const log = await DataService.createSiteLog(req.body);
    res.status(201).json(log);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/site-logs/:id', requireAdmin, async (req, res) => {
  try {
    const updated = await DataService.updateSiteLog(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'ไม่พบบันทึกนี้' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/site-logs/:id', requireAdmin, async (req, res) => {
  try {
    await DataService.deleteSiteLog(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/site-logs/:id/feedback', async (req, res) => {
  try {
    const feedback = await DataService.addSiteLogFeedback(req.params.id, req.body);
    res.status(201).json({ success: true, data: feedback });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/site-logs/:id/feedback/:index/respond', requireAdmin, async (req, res) => {
  try {
    await DataService.respondFeedback(req.params.id, req.params.index, req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Rebar Cutting List & BBS (ถอดเหล็กเส้น & ตารางตัดเศษ) ---
app.get('/api/rebar', async (req, res) => {
  try {
    const items = await DataService.getRebarItems();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/rebar/summary', async (req, res) => {
  try {
    const summary = await DataService.getRebarSummary();
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ดึงรายการหมวดหมู่และชื่อชิ้นส่วนที่มีอยู่ในระบบทั้งหมด (สำหรับ AutoCAD & ปลั๊กอิน)
// รายชื่อกลุ่ม/หมวดงานทั้งหมดในระบบ ส่งให้ AutoCAD ซิงก์ข้อมูลตรงกัน
app.get('/api/rebar/groups.txt', async (req, res) => {
  try {
    const items = await DataService.getRebarItems();
    const groups = [...new Set(items.map(x => (x.group || x.category || '').trim()).filter(Boolean))];
    const defaultGroups = ['งานเสา NO.100', 'F1-C1 NO.1', 'F2-C2A NO.2', 'ฐานราก F1', 'งานเสา', 'งานคาน', 'งานพื้น', 'งานโครงสร้างเหล็ก', 'งานสุขาภิบาล/ท่อ'];
    const merged = [...new Set([...groups, ...defaultGroups])];
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(merged.join('\n'));
  } catch (err) {
    res.status(500).send('ERROR');
  }
});

app.get('/api/rebar/metadata.txt', async (req, res) => {
  try {
    const items = await DataService.getRebarItems();
    const groups = [...new Set(items.map(x => (x.group || x.category || '').trim()).filter(Boolean))];
    const members = [...new Set(items.map(x => (x.label || x.member || '').trim()).filter(Boolean))];
    const finalGroups = groups.length > 0 ? groups : ['เหล็กเสริมเสา', 'F1-C1 NO.1', 'งานเสา', 'งานคาน', 'ฐานรากทั่วไป'];
    const finalMembers = members.length > 0 ? members : ['เสา C1', 'เสา C2', 'คาน B1', 'คาน B2', 'ฐานราก F1', 'พื้น S1'];
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(`GROUPS:${finalGroups.join('|')}\nMEMBERS:${finalMembers.join('|')}`);
  } catch (err) {
    res.status(500).send('ERROR');
  }
});

app.get('/api/rebar/groups', async (req, res) => {
  try {
    const items = await DataService.getRebarItems();
    const groups = [...new Set(items.map(x => (x.group || x.category || '').trim()).filter(Boolean))];
    const members = [...new Set(items.map(x => (x.label || x.member || '').trim()).filter(Boolean))];
    res.json({
      groups: groups.length > 0 ? groups : ['เหล็กเสริมเสา', 'F1-C1 NO.1', 'งานเสา', 'งานคาน', 'ฐานรากทั่วไป'],
      members: members.length > 0 ? members : ['เสา C1', 'เสา C2', 'คาน B1', 'คาน B2', 'ฐานราก F1', 'พื้น S1']
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/rebar', async (req, res) => {
  try {
    const item = await DataService.createRebarItem(req.body);
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/rebar/:id', async (req, res) => {
  try {
    const updated = await DataService.updateRebarItem(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'ไม่พบรายการเหล็กเส้นนี้' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/rebar/:id', async (req, res) => {
  try {
    await DataService.deleteRebarItem(req.params.id);
    res.json({ success: true, message: 'ลบรายการเหล็กเส้นเรียบร้อย' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/rebar/sync', async (req, res) => {
  try {
    const { items } = req.body;
    const synced = await DataService.bulkSyncRebar(items);
    res.json({ success: true, message: 'ซิงค์ข้อมูลเหล็กเส้นเรียบร้อย', count: synced.length, items: synced });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Rebar Offcuts API (คลังเศษเหล็กสะสม & การนำเศษกลับมาใช้) ---
app.get('/api/rebar/offcuts', async (req, res) => {
  try {
    const offcuts = await DataService.getRebarOffcuts();
    res.json(offcuts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/rebar/offcuts/:id', async (req, res) => {
  try {
    const updated = await DataService.updateRebarOffcut(req.params.id, req.body);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/rebar/offcuts/:id/use', async (req, res) => {
  try {
    const { usedFor } = req.body;
    const ok = await DataService.markOffcutUsed(req.params.id, usedFor);
    res.json({ success: ok });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/rebar/offcuts/:id', async (req, res) => {
  try {
    await DataService.deleteRebarOffcut(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Download AutoCAD AutoLISP Plugin (.lsp)
app.get('/api/rebar/plugin/autocad.lsp', async (req, res) => {
  try {
    const host = req.get('x-forwarded-host') || req.get('host') || 'portfolio-yutthakan.onrender.com';
    const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
    const baseUrl = `${protocol}://${host}`;

    const lspFilePath = path.join(__dirname, '../rebar_sync.lsp');
    let lspContent = '';
    if (fs.existsSync(lspFilePath)) {
      lspContent = fs.readFileSync(lspFilePath, 'utf8');
    } else {
      const altPath = path.join(process.cwd(), 'rebar_sync.lsp');
      if (fs.existsSync(altPath)) {
        lspContent = fs.readFileSync(altPath, 'utf8');
      }
    }

    if (!lspContent) {
      return res.status(500).send(';; rebar_sync.lsp not found on server');
    }

    // อัปเดต URL เซิร์ฟเวอร์ให้ตรงกับ Host ปัจจุบันอัตโนมัติ
    lspContent = lspContent.replace(/https:\/\/portfolio-yutthakan\.onrender\.com/g, baseUrl);

    // ดึงหมวดหมู่และชิ้นส่วนที่มีอยู่ในระบบปัจจุบันมาใส่ใน LISP
    try {
      const items = await DataService.getRebarItems();
      const dbGroups = [...new Set(items.map(x => (x.group || x.category || '').trim()).filter(Boolean))];
      const dbMembers = [...new Set(items.map(x => (x.label || x.member || '').trim()).filter(Boolean))];
      if (dbGroups.length > 0) {
        const groupsLsp = dbGroups.map(g => `"${g.replace(/"/g, '\\"')}"`).join(' ');
        lspContent = lspContent.replace(/\(setq \*rebar-groups\* \(list [^)]+\)\)/, `(setq *rebar-groups* (list ${groupsLsp}))`);
      }
      if (dbMembers.length > 0) {
        const membersLsp = dbMembers.map(m => `"${m.replace(/"/g, '\\"')}"`).join(' ');
        lspContent = lspContent.replace(/\(setq \*rebar-members\* \(list [^)]+\)\)/, `(setq *rebar-members* (list ${membersLsp}))`);
      }
    } catch (err) {
      console.warn('Could not inject dynamic groups/members:', err.message);
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="rebar_sync.lsp"');
    res.send(lspContent);
  } catch (err) {
    console.error('Error serving autocad.lsp:', err);
    res.status(500).send(';; Error generating lsp file');
  }
});

// Download SketchUp Ruby Plugin (.rb)
app.get('/api/rebar/plugin/sketchup.rb', (req, res) => {
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
  const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
  const baseUrl = `${protocol}://${host}`;

  const rbContent = `# =========================================================================
# SketchUp Ruby Extension: Yutthakan Structural Material Live Sync v4.0
# พัฒนาสำหรับคุณยุทธการ คำกลอน (SketchUp & BBS Specialist)
# มีเมนูย่อยแยกตามหมวดวัสดุ 7 หมวดอย่างชัดเจน
# =========================================================================
require 'sketchup.rb'
require 'net/http'
require 'json'
require 'uri'

module YutthakanStructuralSync
  API_BASE_URL = '${baseUrl}/api/rebar'
  WEB_UI_URL   = '${baseUrl}/#admin-rebar'

  # 1. เปิดหน้าต่าง Live Sync Web Dialog
  def self.open_live_dialog
    options = {
      dialog_title: "ระบบจัดการวัสดุโครงสร้าง & Live Sync - ยุทธการ คำกลอน",
      preferences_key: "YutthakanMaterialDialog",
      scrollable: true,
      resizable: true,
      width: 1100,
      height: 750,
      min_width: 850,
      min_height: 550
    }
    dialog = UI::HtmlDialog.new(options)
    dialog.set_url(WEB_UI_URL)
    dialog.show
  end

  # 2. ป้อนข้อมูลถอดวัสดุด่วนตามหมวด
  def self.quick_takeoff(category_name, default_type, default_len)
    prompts = ["กลุ่ม/หมวดงาน:", "ชื่อส่วนโครงสร้าง:", "ขนาดวัสดุ:", "ความยาวตัดใช้ (ม.):", "จำนวน (ท่อน/ชิ้น):"]
    defaults = ["งานโครงสร้างทั่วไป", "ชิ้นส่วน", default_type, default_len.to_s, "1"]
    input = UI.inputbox(prompts, defaults, "ถอดวัสดุ: #{category_name}")
    return unless input

    grp, mem, btype, cut, qty = input
    payload = {
      materialCategory: category_name,
      group: grp,
      label: mem,
      rebarType: btype,
      cutLength: cut.to_f,
      quantity: qty.to_i
    }

    uri = URI.parse(API_BASE_URL)
    http = Net::HTTP.new(uri.host, uri.port)
    http.use_ssl = (uri.scheme == 'https')
    request = Net::HTTP::Post.new(uri.request_uri, { 'Content-Type' => 'application/json' })
    request.body = payload.to_json

    response = http.request(request)
    if response.is_a?(Net::HTTPSuccess)
      UI.messagebox("บันทึก [#{category_name}] #{mem} (#{btype}) ขึ้นระบบเรียบร้อย!")
    else
      UI.messagebox("เกิดข้อผิดพลาดในการส่งข้อมูล: #{response.message}")
    end
  rescue => e
    UI.messagebox("เกิดข้อผิดพลาด: #{e.message}")
  end

  # 3. วาดโมเดล 3D เหล็กเส้นจริงตามตาราง BBS ใน SketchUp
  def self.draw_3d_rebars
    model = Sketchup.active_model
    model.start_operation("สร้าง 3D เหล็กเส้นจริง", true)

    begin
      uri = URI.parse(API_BASE_URL)
      response = Net::HTTP.get_response(uri)
      if response.is_a?(Net::HTTPSuccess)
        items = JSON.parse(response.body)
        origin_x = 0

        items.each do |item|
          cat = item['materialCategory'] || 'rebar'
          bar_type = item['barType'] || item['rebarType'] || 'DB20'
          cut_length = (item['cutLength'] || 6.0).to_f.m
          qty = (item['quantity'] || 1).to_i

          if cat == 'plate'
            w = ((item['plateWidth'] || 300).to_f / 1000.0).m
            l = ((item['plateLength'] || 300).to_f / 1000.0).m
            th = ((item['plateThickness'] || 6).to_f / 1000.0).m
            qty.times do |q_idx|
              pts = [
                Geom::Point3d.new(origin_x.m, (q_idx * 0.5).m, 0),
                Geom::Point3d.new(origin_x.m + w, (q_idx * 0.5).m, 0),
                Geom::Point3d.new(origin_x.m + w, (q_idx * 0.5).m + l, 0),
                Geom::Point3d.new(origin_x.m, (q_idx * 0.5).m + l, 0)
              ]
              face = model.entities.add_face(pts)
              face.pushpull(th) if face
            end
            origin_x += (w.to_m + 0.3)
          else
            diameter_mm = bar_type.gsub(/\D/, '').to_f
            diameter_mm = 20.0 if diameter_mm == 0
            radius = (diameter_mm / 2.0).mm

            qty.times do |q_idx|
              center_point = Geom::Point3d.new(origin_x.m, (q_idx * 0.25).m, 0)
              circle = model.entities.add_circle(center_point, Geom::Vector3d.new(0, 0, 1), radius)
              face = model.entities.add_face(circle)
              face.pushpull(cut_length) if face
            end
            origin_x += 0.5
          end
        end

        model.commit_operation
        UI.messagebox("สร้างโมเดล 3D วัสดุจริงตามตารางสำเร็จเรียบร้อย!")
      else
        UI.messagebox("ไม่สามารถดึงข้อมูลจาก Server ได้")
      end
    rescue => e
      UI.messagebox("เกิดข้อผิดพลาด: #{e.message}")
    end
  end
end

if !defined?(@yutthakan_structural_menu_loaded)
  plugins_menu = UI.menu("Plugins")
  main_menu = plugins_menu.add_submenu("ระบบถอดวัสดุโครงสร้าง & Live Sync (ยุทธการ)")

  main_menu.add_item("1. ถอดเหล็กเส้น (Rebar)") { YutthakanStructuralSync.quick_takeoff('rebar', 'DB20', 6.0) }
  main_menu.add_item("2. ถอดเหล็กบีม (H-Beam / I-Beam / WF)") { YutthakanStructuralSync.quick_takeoff('beam', 'H 150x150x7x10 mm.', 6.0) }
  main_menu.add_item("3. ถอดเหล็กเพลท & J-Bolt (Steel Plate)") { YutthakanStructuralSync.quick_takeoff('plate', 'เพลท 300x300x6mm', 0) }
  main_menu.add_item("4. ถอดเหล็กกล่อง / ตัวซี C / ท่อกลม") { YutthakanStructuralSync.quick_takeoff('box_c_pipe', 'SHS 50x50x2.3 mm.', 6.0) }
  main_menu.add_item("5. ถอดท่อ PVC & ข้อต่อ-วาล์ว") { YutthakanStructuralSync.quick_takeoff('pvc', 'PVC 8.5 2"', 4.0) }
  main_menu.add_separator
  main_menu.add_item("6. สร้างโมเดล 3D วัสดุจริงใน SketchUp") { YutthakanStructuralSync.draw_3d_rebars }
  main_menu.add_item("7. เปิดหน้าต่าง Live Sync Web (คลังเศษ & ตารางรวม)") { YutthakanStructuralSync.open_live_dialog }

  @yutthakan_structural_menu_loaded = true
end
`;

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="rebar_live_sync.rb"');
  res.send(rbContent);
});

// ========================================================
// Export Excel (XLSX) – ตารางสรุปถอดเหล็กเส้น BBS ครบสมบูรณ์
// ========================================================
// Export BBS & Offcuts เป็นไฟล์ Excel (.xlsx) แบบจัดแต่งสี/กรอบ/สูตร ตรงตามหน้าเว็บ!
// ========================================================
app.get('/api/rebar/export/bbs.xlsx', async (req, res) => {
  try {
    // เรียก getRebarOffcuts ก่อน getRebarItems เพื่อให้ PASS 0 ซ่อมลิงก์ที่หลุดและรวมเศษซ้ำครบก่อนส่งออก
    const offcuts = await DataService.getRebarOffcuts();
    const items = await DataService.getRebarItems();

    const category = String(req.query.category || 'all').trim();
    const group = req.query.group || '';
    const xlsxBuffer = await buildBbsWorkbookBuffer(items, offcuts, {
      category,
      sortBy: req.query.sortBy || (['wall_finish', 'ceiling', 'area_sqm', 'concrete'].includes(category) ? 'name' : 'size'),
      sortDir: req.query.sortDir || 'asc',
      group,
      size: req.query.size || '',
      minUsable: req.query.minUsable || 1.5
    });

    const dateTag = new Date().toISOString().slice(0, 10);
    const categoryFilePrefixes = {
      all: 'BOQ_ถอดวัสดุรวมทุกหมวด',
      rebar: 'รายการถอดเหล็ก_BBS',
      concrete: 'รายการงานปูนคอนกรีต',
      wall_finish: 'รายการงานผนังก่อ-ฉาบ-ทาสี',
      ceiling: 'รายการงานฝ้าเพดาน',
      area_sqm: 'รายการงานคิดเป็นตารางเมตร',
      beam: 'รายการงานเหล็กบีม',
      plate: 'รายการงานเหล็กเพลท_JBolt',
      box_c_pipe: 'รายการงานเหล็กรูปพรรณ',
      pvc: 'รายการงานท่อPVC'
    };
    const basePrefix = categoryFilePrefixes[category] || 'รายการถอดวัสดุ_BOQ';
    const cleanGroup = group && group !== 'ทั้งหมด'
      ? `_${String(group).replace(/[\\/:*?"<>|\r\n]+/g, '').trim().slice(0, 32)}`
      : '';
    const fileName = `${basePrefix}${cleanGroup}_${dateTag}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`);
    res.send(xlsxBuffer);
  } catch (err) {
    console.error('[Export BBS XLSX Error]', err);
    res.status(500).json({ error: err.message });
  }
});

// Export คลังเศษเหล็กสะสม (.xlsx) — ปุ่มส่งออกจากหน้าคลังเศษเหล็กโดยตรง!
app.get('/api/rebar/export/offcuts.xlsx', async (req, res) => {
  try {
    // เรียก getRebarItems ก่อนเพื่อให้ระบบ auto-reconcile ซิงก์ข้อมูลเรียบร้อย
    await DataService.getRebarItems();
    const offcuts = await DataService.getRebarOffcuts();

    const xlsxBuffer = await buildOffcutsWorkbookBuffer(offcuts, {
      filter: req.query.filter || 'all',
      type: req.query.type || '',
      minUsable: req.query.minUsable || 1.5,
      sortBy: req.query.sortBy || 'length',
      sortDir: req.query.sortDir || 'desc'
    });

    const fileName = `คลังเศษเหล็กสะสม_${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`);
    res.send(xlsxBuffer);
  } catch (err) {
    console.error('[Export Offcuts XLSX Error]', err);
    res.status(500).json({ error: err.message });
  }
});

// Export รายการคำนวณฐานรากเสาเข็มเยื้องศูนย์ & คานร่วม Strap Beam (.xlsx พร้อมสูตรคำนวณจริง)
app.post('/api/eccentric-pile/export.xlsx', async (req, res) => {
  try {
    const payload = req.body || {};
    const xlsxBuffer = await buildEccentricPileWorkbookBuffer(payload);
    const rawName = String(payload.footingName || 'Footing').replace(/[\\/:*?"<>|\r\n]+/g, '').trim().slice(0, 32) || 'Footing';
    const dateTag = new Date().toISOString().slice(0, 10);
    const fileName = `รายการคำนวณเสาเข็มเยื้องศูนย์_${rawName}_${dateTag}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`);
    res.send(xlsxBuffer);
  } catch (err) {
    console.error('[Export Eccentric Pile XLSX Error]', err);
    res.status(500).json({ error: err.message });
  }
});

// Export แบบแปลน + รูปตัดฐานรากเยื้องศูนย์ & คานร่วม (.DXF เลือกเวอร์ชัน AutoCAD 2007-2022 / R12 และสไตล์ธรรมดา/สวยงามได้!)
app.post('/api/eccentric-pile/export.dxf', async (req, res) => {
  try {
    const payload = req.body || {};
    const version = String(req.query.version || payload.dxfVersion || '2007').toUpperCase();
    const cadStyle = String(req.query.style || payload.cadStyle || 'detailed').toLowerCase();
    const dxf = buildEccentricPileDxf(payload, version, cadStyle);
    const rawName = String(payload.footingName || 'Footing').replace(/[\\/:*?"<>|\r\n]+/g, '').trim().slice(0, 32) || 'Footing';
    const styleTag = cadStyle === 'standard' ? 'Simple' : 'Detailed';
    const fileName = `แบบขยายเสาเข็มเยื้องศูนย์_${rawName}_${styleTag}_CAD${version}.dxf`;
    res.setHeader('Content-Type', 'application/dxf; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`);
    res.send(dxf);
  } catch (err) {
    console.error('[Export Eccentric Pile DXF Error]', err);
    res.status(500).json({ error: err.message });
  }
});

// Export แบบแปลน + รูปตัดฐานรากเยื้องศูนย์ & คานร่วม (.LSP AutoLISP เปิดได้ทุกเวอร์ชัน 2007-2025)
app.post('/api/eccentric-pile/export.lsp', async (req, res) => {
  try {
    const payload = req.body || {};
    const cadStyle = String(req.query.style || payload.cadStyle || 'detailed').toLowerCase();
    const lsp = buildEccentricPileLsp(payload, cadStyle);
    const rawName = String(payload.footingName || 'Footing').replace(/[\\/:*?"<>|\r\n]+/g, '').trim().slice(0, 32) || 'Footing';
    const fileName = `แบบขยายเสาเข็มเยื้องศูนย์_${rawName}.lsp`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`);
    res.send(lsp);
  } catch (err) {
    console.error('[Export Eccentric Pile LSP Error]', err);
    res.status(500).json({ error: err.message });
  }
});

// Export CSV (legacy – ยังคงไว้เพื่อ AutoCAD DataLink)
app.get('/api/rebar/export/bbs.csv', async (req, res) => {
  try {
    const items = await DataService.getRebarItems();
    let csv = 'ลำดับ,ชิ้นส่วนโครงสร้าง,ขนาดเหล็ก,ความยาวมาตรฐาน (ม.),ความยาวตัด (ม.),จำนวน (ท่อน),ได้ท่อน/เส้น,สั่งเส้นเต็ม (เส้น),เศษเหลือ/เส้น (ม.),รวมความยาวตัด (ม.),รวมเศษเหลือ (ม.),น้ำหนักต่อเมตร (กก./ม.),น้ำหนักรวม (กก.),% เศษสูญเสีย\n';
    items.forEach((it, idx) => {
      const label = it.label || it.member || '-';
      const type = it.rebarType || it.barType || 'DB20';
      const stdLen = it.standardLength || 12;
      const cutLen = it.cutLength || 0;
      const qty = it.quantity || 1;
      const pieces = it.piecesPerBar || it.piecesPerStandardBar || 1;
      const bars = it.standardBarsNeeded !== undefined ? it.standardBarsNeeded : (it.barsNeeded || 0);
      const offcut = it.offcutPerBar || 0;
      const totalCut = it.totalCutLength || 0;
      const totalOffcut = it.totalScrapLength !== undefined ? it.totalScrapLength : (it.totalOffcutLength || 0);
      const unitW = it.unitWeight || it.weightPerMeter || 2.47;
      const totalW = it.totalWeightKg !== undefined ? it.totalWeightKg : (it.weightKg || 0);
      const waste = it.scrapPercent !== undefined ? it.scrapPercent : (it.wastePercent || 0);
      csv += `${idx + 1},"${label}","${type}",${stdLen},${cutLen},${qty},${pieces},${bars},${offcut},${totalCut},${totalOffcut},${unitW},${totalW},${waste}%\n`;
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="rebar_bbs_${Date.now()}.csv"`);
    res.send('\uFEFF' + csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// System Status & Backup
app.get('/api/status', async (req, res) => {
  try {
    const status = await DataService.getDBStatus();
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/backup', requireAdmin, async (req, res) => {
  try {
    const profile = await DataService.getProfile();
    const projects = await DataService.getProjects();
    const messages = await DataService.getMessages();
    const siteLogs = await DataService.getSiteLogs(true);
    const vaultItems = await DataService.getVaultItems();
    const rebarItems = await DataService.getRebarItems();
    const rebarOffcuts = await DataService.getRebarOffcuts();
    const backupData = {
      exportDate: new Date().toISOString(),
      appName: 'Yutthakan Portfolio & Architectural Management',
      profile,
      projects,
      messages,
      siteLogs,
      vaultItems,
      rebarItems,
      rebarOffcuts
    };
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=portfolio_backup_${Date.now()}.json`);
    res.send(JSON.stringify(backupData, null, 2));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// AI AutoCAD Live Drawing Studio Endpoints (PDF / Image -> AutoCAD 2022 Live)
// =========================================================================
app.get('/api/cad-ai/jobs', requireAdmin, async (req, res) => {
  try {
    const jobs = await DataService.getCadAiJobs();
    res.json({
      jobs,
      hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const cadUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 18 * 1024 * 1024 }
});

// Fast Binary Multipart Upload for PDF / Image (Zero Base64 JSON RAM overhead -> 502-proof on Render!)
app.post('/api/cad-ai/analyze-upload', requireAdmin, cadUpload.single('file'), async (req, res) => {
  try {
    const body = req.body || {};
    const title = body.title || '';
    const drawingType = body.drawingType || 'auto';
    const scale = body.scale || '1:100';
    const instructions = body.instructions || '';
    const apiKey = body.apiKey || '';
    const pdfPage = Number(body.pdfPage) || 1;
    const sourcePreview = body.sourcePreview && body.sourcePreview.length < 250000 ? body.sourcePreview : '';
    let clientTracedEntities = null;
    if (body.clientTracedEntities) {
      try { clientTracedEntities = JSON.parse(body.clientTracedEntities); } catch {}
    }

    const uploadedFile = req.file;
    // Decode UTF-8 Thai filename safely if latin1-encoded by multer
    let fileName = body.fileName || uploadedFile?.originalname || '';
    if (uploadedFile && !body.fileName) {
      try { fileName = Buffer.from(uploadedFile.originalname, 'latin1').toString('utf8'); } catch {}
    }
    const fileType = body.fileType || uploadedFile?.mimetype || '';
    const fileBuf = uploadedFile?.buffer || null;
    const isPdf = fileType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');
    const scaleNum = parseInt(String(scale).split(':')[1], 10) || 100;

    let cadResult = null;
    let usedEngine = 'parametric-ai';
    let engineNote = '';

    // 1. Gemini Vision AI if key configured
    const effectiveKey = (apiKey || process.env.GEMINI_API_KEY || '').trim();
    if (effectiveKey && drawingType !== 'pdf_vector' && drawingType !== 'image_trace') {
      const geminiRes = await analyzeWithGeminiVision({
        base64Data: fileBuf ? fileBuf.toString('base64') : '',
        mimeType: fileType || (isPdf ? 'application/pdf' : 'image/png'),
        prompt: instructions || title,
        drawingType,
        scale,
        apiKey: effectiveKey
      });
      if (geminiRes.success && geminiRes.data) {
        cadResult = geminiRes.data;
        usedEngine = `gemini-vision (${geminiRes.model})`;
        engineNote = 'วิเคราะห์แบบจากไฟล์ด้วย Gemini Vision AI สำเร็จ';
      } else {
        engineNote = `Gemini fallback: ${geminiRes.error}`;
      }
    }

    // 2. Streaming Buffer Vector PDF extraction (zero base64, 3.5s budget)
    let hasVectorPdf = false;
    let hasRasterImage = !isPdf && Boolean(fileBuf);
    let imageRotation = 0;

    if (!cadResult && isPdf && fileBuf) {
      const pdfVec = extractVectorsFromPdfBuffer(fileBuf, scaleNum);
      if (pdfVec.success && pdfVec.entities.length > 0) {
        hasVectorPdf = true;
        cadResult = sanitizeCadDrawing({
          title: title || fileName.replace(/\.[^.]+$/, '') || 'แบบ PDF',
          summary: pdfVec.message,
          scale,
          units: 'mm',
          layers: DEFAULT_CAD_LAYERS,
          entities: pdfVec.entities
        }, scale);
        usedEngine = 'pdf-vector + native-pdfimport';
        engineNote = pdfVec.message;
      } else {
        // Scanned raster PDF (e.g., signed blueprint photo inside PDF) -> extract embedded JPEG & rotation for OCR + Line Vectorizer!
        const embImg = extractEmbeddedImageFromPdfBuffer(fileBuf);
        hasRasterImage = embImg.success;
        imageRotation = embImg.rotation || 0;
        cadResult = {
          title: title || fileName.replace(/\.[^.]+$/, '') || 'แบบ PDF สแกน',
          summary: embImg.success
            ? 'ตรวจพบ PDF แบบภาพสแกน — กำลังเตรียมอ่านตัวหนังสือ (ไทย/อังกฤษ OCR) และแกะเส้น CAD อัตโนมัติ'
            : (pdfVec.message || 'พร้อมนำเข้า AutoCAD 2022 แบบ Native PDFIMPORT'),
          scale,
          units: 'mm',
          layers: DEFAULT_CAD_LAYERS,
          entities: []
        };
        usedEngine = embImg.success ? 'scanned-pdf-ocr' : 'native-pdfimport';
        engineNote = cadResult.summary;
      }
    }

    // 3. Client-side Image Edge Tracer + OCR (from direct PNG/JPG upload)
    if (!cadResult && Array.isArray(clientTracedEntities) && clientTracedEntities.length > 0) {
      const textCount = clientTracedEntities.filter(e => e.type === 'TEXT').length;
      const lineCount = clientTracedEntities.length - textCount;
      cadResult = sanitizeCadDrawing({
        title: title || `แกะแบบจากรูป ${fileName || 'Image'}`,
        summary: `แกะเส้น CAD จากภาพ ${lineCount.toLocaleString()} เส้น + อ่านตัวหนังสือ (ไทย/อังกฤษ) ${textCount.toLocaleString()} รายการ (สเกล ${scale})`,
        scale,
        units: 'mm',
        layers: DEFAULT_CAD_LAYERS,
        entities: clientTracedEntities
      }, scale);
      usedEngine = textCount > 0 ? 'image-trace + ocr-tha-eng' : 'image-trace';
      engineNote = cadResult.summary;
    }

    // 4. Smart Parametric fallback
    if (!cadResult) {
      cadResult = generateParametricCad({
        drawingType,
        prompt: instructions || title,
        title,
        scale
      });
      usedEngine = 'parametric-ai';
      if (!engineNote) engineNote = 'สร้างแบบมาตรฐานโครงสร้าง/สถาปัตย์อัตโนมัติจากคำสั่ง';
    }

    const jobId = `cad-${Date.now()}`;
    let hasPdf = false;
    if (fileBuf) {
      const savedSource = await DataService.saveCadAiSourceFile(jobId, {
        fileName: fileName || (isPdf ? `${jobId}.pdf` : `${jobId}.png`),
        mimeType: isPdf ? 'application/pdf' : (fileType || 'image/png'),
        buffer: fileBuf
      });
      if (isPdf) hasPdf = savedSource;
    }

    const savedJob = await DataService.createCadAiJob({
      id: jobId,
      title: title || cadResult.title,
      summary: cadResult.summary || engineNote,
      category: drawingType,
      scale: cadResult.scale || scale,
      units: cadResult.units || 'mm',
      engine: usedEngine,
      instructions,
      sourceFileName: fileName,
      sourceFileType: fileType,
      sourcePreview,
      hasPdf,
      hasVectorPdf,
      hasRasterImage,
      imageRotation,
      pdfPage,
      layers: cadResult.layers,
      entities: cadResult.entities,
      status: 'queued'
    });

    res.json({ success: true, job: savedJob, note: engineNote });
  } catch (err) {
    console.error('CAD AI analyze-upload error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/cad-ai/analyze', requireAdmin, async (req, res) => {
  try {
    const {
      title = '',
      drawingType = 'auto',
      scale = '1:50',
      instructions = '',
      fileName = '',
      fileType = '',
      fileData = '',
      sourcePreview = '',
      clientTracedEntities = null,
      apiKey = ''
    } = req.body || {};

    const scaleNum = parseInt(String(scale).split(':')[1], 10) || 100;
    let cadResult = null;
    let usedEngine = 'parametric-ai';
    let engineNote = '';

    // 1. If Gemini API key is available AND user wants AI vision (not forced pdf_vector / image_trace)
    const effectiveKey = (apiKey || process.env.GEMINI_API_KEY || '').trim();
    if (effectiveKey && drawingType !== 'pdf_vector' && drawingType !== 'image_trace') {
      const geminiRes = await analyzeWithGeminiVision({
        base64Data: fileData,
        mimeType: fileType || (fileName.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png'),
        prompt: instructions || title,
        drawingType,
        scale,
        apiKey: effectiveKey
      });
      if (geminiRes.success && geminiRes.data) {
        cadResult = geminiRes.data;
        usedEngine = `gemini-vision (${geminiRes.model})`;
        engineNote = 'วิเคราะห์แบบจากไฟล์ด้วย Gemini Vision AI สำเร็จ';
      } else {
        engineNote = `Gemini fallback: ${geminiRes.error}`;
      }
    }

    // 2. Native Vector PDF extraction if a PDF file was uploaded and no Gemini result yet
    const isPdf = fileType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');
    if (!cadResult && isPdf && fileData) {
      const pdfVec = extractVectorsFromPdfBase64(fileData, scaleNum);
      if (pdfVec.success && pdfVec.entities.length > 0) {
        cadResult = sanitizeCadDrawing({
          title: title || `แปลงเวกเตอร์จาก ${fileName || 'PDF'}`,
          summary: pdfVec.message,
          scale,
          units: 'mm',
          layers: DEFAULT_CAD_LAYERS,
          entities: pdfVec.entities
        }, scale);
        usedEngine = 'pdf-vector + native-pdfimport';
        engineNote = pdfVec.message;
      } else {
        // Still keep as PDF Native Import job so AutoCAD 2022 PDFIMPORT draws the exact original PDF!
        cadResult = {
          title: title || (fileName ? fileName.replace(/\.[^.]+$/, '') : 'แบบ PDF พร้อมนำเข้า AutoCAD'),
          summary: pdfVec.message || 'พร้อมนำเข้า AutoCAD 2022 แบบ Native PDFIMPORT 100% แม่นยำทุกเส้น',
          scale,
          units: 'mm',
          layers: DEFAULT_CAD_LAYERS,
          entities: []
        };
        usedEngine = 'native-pdfimport';
        engineNote = cadResult.summary;
      }
    }

    // 3. Client-side Image Edge Tracer fallback (if user uploaded an image and traced lines in browser)
    if (!cadResult && Array.isArray(clientTracedEntities) && clientTracedEntities.length > 0) {
      cadResult = sanitizeCadDrawing({
        title: title || `แกะเส้น CAD จากรูป ${fileName || 'Image'}`,
        summary: `แกะเส้นขอบโครงสร้างจากรูปภาพอัตโนมัติจำนวน ${clientTracedEntities.length} เส้น (สเกล ${scale})`,
        scale,
        units: 'mm',
        layers: DEFAULT_CAD_LAYERS,
        entities: clientTracedEntities
      }, scale);
      usedEngine = 'image-trace';
      engineNote = `แกะเส้นจากรูปภาพอัตโนมัติ ${clientTracedEntities.length} เส้น`;
    }

    // 4. Smart Parametric Structural / Architectural CAD Generator
    if (!cadResult) {
      cadResult = generateParametricCad({
        drawingType,
        prompt: instructions || title,
        title,
        scale
      });
      usedEngine = 'parametric-ai';
      if (!engineNote) {
        engineNote = 'สร้างแบบมาตรฐานโครงสร้าง/สถาปัตย์อัตโนมัติจากคำสั่ง';
      }
    }

    const jobId = `cad-${Date.now()}`;
    let hasPdf = false;
    if (isPdf && fileData) {
      hasPdf = await DataService.saveCadAiSourceFile(jobId, {
        fileName: fileName || `${jobId}.pdf`,
        mimeType: 'application/pdf',
        base64Data: fileData
      });
    }

    const savedJob = await DataService.createCadAiJob({
      id: jobId,
      title: title || cadResult.title,
      summary: cadResult.summary || engineNote,
      category: drawingType,
      scale: cadResult.scale || scale,
      units: cadResult.units || 'mm',
      engine: usedEngine,
      instructions,
      sourceFileName: fileName,
      sourceFileType: fileType,
      sourcePreview: sourcePreview && sourcePreview.length < 300000 ? sourcePreview : '',
      hasPdf,
      pdfPage: Number(req.body?.pdfPage) || 1,
      layers: cadResult.layers,
      entities: cadResult.entities,
      status: 'queued'
    });

    res.json({ success: true, job: savedJob, note: engineNote });
  } catch (err) {
    console.error('CAD AI analyze error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Direct CAD Job creation (also allows Antigravity AI Chat to push live CAD drawings directly)
app.post('/api/cad-ai/jobs', async (req, res) => {
  try {
    const body = req.body || {};
    const sanitized = sanitizeCadDrawing(body, body.scale || '1:50');
    const savedJob = await DataService.createCadAiJob({
      ...body,
      ...sanitized,
      engine: body.engine || 'antigravity-live',
      status: 'queued'
    });
    res.json({ success: true, job: savedJob });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Push existing job to top of Live AutoCAD queue
app.post('/api/cad-ai/jobs/:id/push-live', requireAdmin, async (req, res) => {
  try {
    const updated = await DataService.updateCadAiJob(req.params.id, {
      status: 'queued',
      livePushId: Date.now()
    });
    if (!updated) return res.status(404).json({ error: 'ไม่พบงาน CAD นี้' });
    res.json({ success: true, job: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mark job as drawn (called by AutoCAD plugin after finishing live drawing)
app.post('/api/cad-ai/jobs/:id/mark-drawn', async (req, res) => {
  try {
    const updated = await DataService.updateCadAiJob(req.params.id, {
      status: 'drawn',
      drawnAt: new Date().toISOString()
    });
    res.json({ success: true, job: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/cad-ai/jobs/:id', requireAdmin, async (req, res) => {
  try {
    await DataService.deleteCadAiJob(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper: for VECTOR PDF jobs only, extract full high-detail geometry (up to 30,000 vectors + 100% of Thai/English texts) for DXF/LSP export
async function resolveFullJobForExport(job) {
  if (!job || !job.hasPdf || job.hasVectorPdf === false || job.hasRasterImage) return job;
  try {
    const file = await DataService.getCadAiSourceFile(job.id);
    if (file && file.buffer) {
      const scaleNum = parseInt(String(job.scale || '1:100').split(':')[1], 10) || 100;
      const fullRes = extractVectorsFromPdfBuffer(file.buffer, scaleNum, {
        maxVectors: 30000,
        maxRawEntities: 60000,
        timeBudgetMs: 6000
      });
      if (fullRes.success && fullRes.entities.length > 0) {
        return { ...job, entities: fullRes.entities, layers: DEFAULT_CAD_LAYERS };
      }
    }
  } catch (e) {
    console.warn('Full PDF export fallback to stored entities:', e.message);
  }
  return job;
}

// Reprocess an existing PDF job to refresh vectors + all decoded Thai/English texts (or detect scanned image!)
app.post('/api/cad-ai/jobs/:id/reprocess', requireAdmin, async (req, res) => {
  try {
    const job = await DataService.getCadAiJobById(req.params.id);
    if (!job) return res.status(404).json({ error: 'ไม่พบงาน CAD นี้' });
    if (!job.hasPdf) return res.json({ success: true, job });
    const file = await DataService.getCadAiSourceFile(job.id);
    if (!file || !file.buffer) return res.status(404).json({ error: 'ไม่พบไฟล์ PDF ต้นฉบับ' });
    const scaleNum = parseInt(String(job.scale || '1:100').split(':')[1], 10) || 100;
    const pdfVec = extractVectorsFromPdfBuffer(file.buffer, scaleNum, { maxVectors: 8000, timeBudgetMs: 3500 });
    if (pdfVec.success && pdfVec.entities.length > 0) {
      const updated = await DataService.updateCadAiJob(job.id, {
        entities: pdfVec.entities,
        summary: pdfVec.message,
        hasVectorPdf: true,
        hasRasterImage: false,
        engine: 'pdf-vector + native-pdfimport',
        status: 'queued',
        livePushId: Date.now()
      });
      return res.json({ success: true, job: updated });
    }
    const embImg = extractEmbeddedImageFromPdfBuffer(file.buffer);
    const updated = await DataService.updateCadAiJob(job.id, {
      hasVectorPdf: false,
      hasRasterImage: embImg.success,
      imageRotation: embImg.rotation || 0,
      engine: embImg.success ? 'scanned-pdf-ocr' : 'native-pdfimport',
      summary: embImg.success ? 'ตรวจพบ PDF ภาพสแกน — พร้อมอ่านตัวหนังสือ (ไทย/อังกฤษ) และแกะเส้น CAD อัตโนมัติ' : pdfVec.message
    });
    res.json({ success: true, job: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save client-side OCR + Vectorized CAD entities back into an existing job (for Scanned PDFs & Images!)
app.put('/api/cad-ai/jobs/:id/entities', requireAdmin, async (req, res) => {
  try {
    const job = await DataService.getCadAiJobById(req.params.id);
    if (!job) return res.status(404).json({ error: 'ไม่พบงาน CAD นี้' });
    const sanitized = sanitizeCadDrawing({
      title: job.title,
      scale: job.scale,
      layers: req.body?.layers || DEFAULT_CAD_LAYERS,
      entities: req.body?.entities || []
    }, job.scale || '1:50');
    const textCount = sanitized.entities.filter(e => e.type === 'TEXT').length;
    const vecCount = sanitized.entities.length - textCount;
    const updateFields = {
      entities: sanitized.entities,
      layers: sanitized.layers,
      engine: req.body?.engine || (textCount > 0 ? 'image-trace + ocr-tha-eng' : 'image-trace'),
      summary: req.body?.summary || `แกะเส้น CAD จากภาพ ${vecCount.toLocaleString()} เส้น + อ่านตัวหนังสือ (ไทย/อังกฤษ) ${textCount.toLocaleString()} รายการ`,
      hasVectorPdf: false,
      status: 'queued',
      livePushId: Date.now()
    };
    if (req.body?.imageRotation !== undefined) {
      updateFields.imageRotation = Number(req.body.imageRotation) || 0;
    }
    if (typeof req.body?.sourcePreview === 'string' && req.body.sourcePreview.length > 0 && req.body.sourcePreview.length < 280000) {
      updateFields.sourcePreview = req.body.sourcePreview;
    }
    const updated = await DataService.updateCadAiJob(job.id, updateFields);
    res.json({ success: true, job: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve Extracted Raster Image from a Scanned PDF OR Uploaded Image (with X-Image-Rotation header!)
app.get('/api/cad-ai/jobs/:id/source-image', async (req, res) => {
  try {
    const job = await DataService.getCadAiJobById(req.params.id);
    const file = await DataService.getCadAiSourceFile(req.params.id);
    if (!file || !file.buffer) return res.status(404).send('Source image not found');
    const isPdf = (file.mimeType || '').includes('pdf') || (file.fileName || '').toLowerCase().endsWith('.pdf');
    if (isPdf) {
      const emb = extractEmbeddedImageFromPdfBuffer(file.buffer);
      if (!emb.success || !emb.buffer) return res.status(404).send('No embedded image in PDF');
      res.setHeader('Content-Type', emb.mimeType || 'image/jpeg');
      res.setHeader('X-Image-Rotation', String(emb.rotation || job?.imageRotation || 0));
      res.setHeader('Access-Control-Expose-Headers', 'X-Image-Rotation');
      return res.send(emb.buffer);
    }
    res.setHeader('Content-Type', file.mimeType || 'image/png');
    res.setHeader('X-Image-Rotation', String(job?.imageRotation || 0));
    res.setHeader('Access-Control-Expose-Headers', 'X-Image-Rotation');
    res.send(file.buffer);
  } catch (err) {
    res.status(500).send('ERROR: ' + err.message);
  }
});

// Export DXF (Full High-Detail + Selectable AutoCAD Version 2007-2022 / R12 + Thai Unicode!)
app.get('/api/cad-ai/jobs/:id/export.dxf', async (req, res) => {
  try {
    const job = await DataService.getCadAiJobById(req.params.id);
    if (!job) return res.status(404).send('Not found');
    const fullJob = await resolveFullJobForExport(job);
    const version = String(req.query.version || '2007').toUpperCase();
    const dxf = generateDxf(fullJob, { version });
    res.setHeader('Content-Type', 'application/dxf; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cad_${job.id}_${version}.dxf"`);
    res.send(dxf);
  } catch (err) {
    res.status(500).send('ERROR: ' + err.message);
  }
});

// Export AutoLISP (.lsp) (Full High-Detail + Thai/English Unicode Text!)
app.get('/api/cad-ai/jobs/:id/export.lsp', async (req, res) => {
  try {
    const job = await DataService.getCadAiJobById(req.params.id);
    if (!job) return res.status(404).send('; Not found');
    const fullJob = await resolveFullJobForExport(job);
    const autoExec = req.query.auto === '1';
    const lsp = generateAutoLisp(fullJob, { autoExecute: autoExec });
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cad_${job.id}.lsp"`);
    res.send(lsp);
  } catch (err) {
    res.status(500).send('; ERROR: ' + err.message);
  }
});

// Export AutoCAD Script (.scr)
app.get('/api/cad-ai/jobs/:id/export.scr', async (req, res) => {
  try {
    const job = await DataService.getCadAiJobById(req.params.id);
    if (!job) return res.status(404).send('; Not found');
    const fullJob = await resolveFullJobForExport(job);
    const scr = generateAutoCadScript(fullJob);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cad_${job.id}.scr"`);
    res.send(scr);
  } catch (err) {
    res.status(500).send('; ERROR: ' + err.message);
  }
});

// Serve Original PDF for exact Native AutoCAD PDFIMPORT & Web Preview
app.get('/api/cad-ai/jobs/:id/source.pdf', async (req, res) => {
  try {
    const file = await DataService.getCadAiSourceFile(req.params.id);
    if (!file || !file.buffer) return res.status(404).send('PDF source not found');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.fileName || 'drawing.pdf')}"`);
    res.send(file.buffer);
  } catch (err) {
    res.status(500).send('ERROR: ' + err.message);
  }
});

// Serve Latest Queued Job Original PDF for AutoCAD AI_DRAW / AI_LIVE Native PDFIMPORT
app.get('/api/cad-ai/live/latest.pdf', async (req, res) => {
  try {
    const job = await DataService.getLatestLiveCadJob();
    if (!job || !job.hasPdf) return res.status(404).send('No PDF source for latest job');
    const file = await DataService.getCadAiSourceFile(job.id);
    if (!file || !file.buffer) return res.status(404).send('PDF file missing');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ai_cad_${job.id}.pdf"`);
    res.send(file.buffer);
  } catch (err) {
    res.status(500).send('ERROR: ' + err.message);
  }
});

// Live Sync Status for AutoCAD AI_LIVE polling
// Format: jobId|livePushId|title|status|hasPdf|scaleNum|pdfPage
app.get('/api/cad-ai/live/status.txt', async (req, res) => {
  try {
    const job = await DataService.getLatestLiveCadJob();
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    if (!job) {
      return res.send('NONE|0|No Job|none|0|100|1');
    }
    const scaleNum = parseInt(String(job.scale || '1:100').split(':')[1], 10) || 100;
    const safeTitle = String(job.title || 'CAD Job').replace(/\|/g, '-').replace(/[\r\n]/g, ' ');
    const useNativePdf = (job.hasPdf && job.hasVectorPdf !== false && !job.hasRasterImage) ? '1' : '0';
    res.send(`${job.id}|${job.livePushId || job.updatedAt || '1'}|${safeTitle}|${job.status || 'queued'}|${useNativePdf}|${scaleNum}|${job.pdfPage || 1}`);
  } catch (err) {
    res.status(500).send('ERROR|0|Server error|error|0|100|1');
  }
});

// Live Latest AutoLISP payload for AutoCAD AI_DRAW / AI_LIVE
app.get('/api/cad-ai/live/latest.lsp', async (req, res) => {
  try {
    const job = await DataService.getLatestLiveCadJob();
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    if (!job) {
      return res.send('(princ "\\n[AI CAD] ยังไม่มีงานในคิวบนหน้าเว็บ กรุณาอัปโหลด PDF/รูปภาพในแท็บ AI เขียนแบบ AutoCAD ก่อน\\n")(princ)');
    }
    const autoExec = req.query.auto === '1';
    const fullJob = await resolveFullJobForExport(job);
    const lsp = generateAutoLisp(fullJob, { autoExecute: autoExec });
    res.send(lsp);
  } catch (err) {
    res.status(500).send(`(princ "\\n[AI CAD Error] ${err.message}\\n")(princ)`);
  }
});

// Static Client Serving (สำหรับ Production / Render — บน Vercel ให้ Edge CDN เสิร์ฟ dist/ โดยตรง)
if (!process.env.VERCEL) {
  const distPath = path.join(__dirname, '../dist');
  if (fs.existsSync(distPath)) {
    app.use('/assets', express.static(path.join(distPath, 'assets'), { maxAge: '30d', immutable: true }));
    app.use(express.static(distPath, { maxAge: '1h' }));
    app.get('*', (req, res) => {
      if (!req.path.startsWith('/api')) {
        res.sendFile(path.join(distPath, 'index.html'));
      }
    });
  }

  // เริ่มต้นเชื่อมต่อ MongoDB Atlas และเปิดพอร์ตเซิร์ฟเวอร์ (เฉพาะโหมดที่ไม่ใช่ Vercel Serverless)
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Portfolio Server running at port ${PORT}`);
    });
  });
}

export default app;
