import React, { useEffect, useState } from 'react';
import { Globe, Bell, HelpCircle, Shield, ChevronRight, X, Sparkles, Info } from 'lucide-react';
import { AI_TONES, DEFAULT_SETTINGS, loadSettings, saveSettings } from '../settings.js';
import { useToast } from '../components/Toast.jsx';
import useModalDismiss from '../hooks/useModalDismiss.js';

const HELP_TOPICS = [
  {
    title: '快速開始',
    items: [
      '到「資料精靈」勾選已收集的單據，或用「拍照上傳」讓 AI 辨識照片摘要。',
      '到「報告」建立新報告或開啟 GRI 完整框架報告，再用 AI 生成段落或一鍵生成全篇。',
      '完成後在報告編輯器右上角「匯出報告」下載 PDF 或 Word（DOCX）。',
    ],
  },
  {
    title: 'AI 寫作風格',
    items: [
      '在「設定 → AI 寫作風格」選擇專業、友善、正式或精簡。',
      '風格會加在每次 AI 對話與報告文字生成的提示詞中。',
      '圖表數據與單據 OCR 屬於結構化輸出，不套用寫作風格。',
    ],
  },
  {
    title: '通知',
    items: [
      '開啟「通知」後，登入期間會即時收到系統與團隊通知，顯示在畫面頂端。',
      '關閉後立即停止接收通知，重新開啟即可恢復。',
    ],
  },
  {
    title: '楷模報告圖書館',
    items: [
      '在報告編輯器右上角點擊書籤圖示，可閱讀或下載台灣與美國標竿企業的永續報告書。',
    ],
  },
  {
    title: '匯出格式與資料',
    items: [
      '匯出支援 PDF 與 Word（DOCX）。Excel 與 PowerPoint 尚未支援。',
      '報告、內容庫與信任紀錄都存在你的帳號下，只有你或所屬組織可存取。',
      '「信任中心」可查看證據追溯紀錄與可選擇性揭露驗證。',
    ],
  },
];

const PRIVACY_TOPICS = [
  {
    title: '我們蒐集哪些資料',
    items: [
      '帳號資料：Email、顯示名稱與頭像（如有設定）。',
      '你建立的內容：報告標題與章節文字、版本紀錄、內容庫片段、AI 對話紀錄（保留最近 50 則）。',
      '你上傳的檔案：單據照片、品牌標誌等。',
      '信任紀錄：證據追溯資料與驗證紀錄。',
    ],
  },
  {
    title: '資料存在哪裡、如何保護',
    items: [
      '資料儲存在 Supabase（PostgreSQL），每筆資料以資料列層級安全（RLS）限制，只有本人或所屬組織可讀寫。',
      '上傳檔案放在私有儲存空間，需經權限驗證才能存取。',
      '瀏覽器只使用公開的 anon key（受 RLS 限制）；AI 與文件服務金鑰只存在伺服器端。',
    ],
  },
  {
    title: 'AI 服務如何處理資料',
    items: [
      '使用 AI 對話、生成或 OCR 時，你輸入的文字與指定附件連結會經伺服器端傳給 AI 服務供應商，用於產生回覆。',
      'AI 服務金鑰不會傳到瀏覽器。',
      '請避免在提示詞或上傳檔案中放入不必要的個人敏感資料。',
    ],
  },
  {
    title: '第三方連結',
    items: [
      '「楷模報告圖書館」連結到各公司官方網站；閱讀與下載受該網站的政策規範。',
    ],
  },
  {
    title: '你的控制權',
    items: [
      '你可以在「報告」頁刪除報告，在「AI 對話」頁清除對話紀錄，在內容庫與信任中心管理個別項目。',
      '目前未提供自助刪除帳號；如需刪除帳號或匯出全部資料，請聯絡所屬組織的管理員。',
    ],
  },
];

const MODALS = {
  help: { title: '幫助中心', label: '幫助中心', topics: HELP_TOPICS, icon: HelpCircle },
  privacy: { title: '隱私政策', label: '隱私政策', topics: PRIVACY_TOPICS, icon: Shield },
};

function InfoModal({ type, onClose }) {
  const open = Boolean(type);
  const meta = type ? MODALS[type] : null;
  useModalDismiss(open, onClose);
  if (!open) return null;
  const Icon = meta.icon;
  return (
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={meta.label}
    >
      <div
        className="w-full max-w-lg bg-white rounded-3xl overflow-hidden animate-scale-in mx-3 flex flex-col"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 pt-4 pb-3 border-b border-gray-100 flex items-center gap-2 bg-gradient-to-r from-primary/5 to-secondary/5 flex-shrink-0">
          <Icon size={18} className="text-primary flex-shrink-0" />
          <h3 className="flex-1 font-bold text-gray-800 text-sm">{meta.title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 text-gray-500"
            aria-label={`關閉${meta.title}`}
          >
            <X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto px-4 py-4 space-y-4">
          {meta.topics.map((topic, i) => (
            <section key={i}>
              <h4 className="text-xs font-bold text-primary mb-1.5">{topic.title}</h4>
              <ul className="space-y-1.5">
                {topic.items.map((item, j) => (
                  <li key={j} className="flex items-start gap-2 text-xs text-gray-600 leading-relaxed">
                    <span className="mt-1.5 w-1 h-1 rounded-full bg-secondary flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS });
  const [infoModal, setInfoModal] = useState(null);
  const [savingKey, setSavingKey] = useState('');
  const showToast = useToast();

  useEffect(() => {
    let alive = true;
    loadSettings().then(s => { if (alive) setSettings(s); });
    return () => { alive = false; };
  }, []);

  const updateSetting = async (key, value) => {
    if (savingKey) return;
    const prev = settings;
    setSettings({ ...settings, [key]: value });
    setSavingKey(key);
    try {
      await saveSettings({ [key]: value });
      if (key === 'notifications') {
        showToast(value ? '已開啟通知，登入期間會即時收到通知' : '已關閉通知，不再接收通知', value ? 'success' : 'info');
      } else if (key === 'aiTone') {
        const tone = AI_TONES.find(t => t.key === value);
        showToast(`AI 寫作風格已設為「${tone?.label || value}」`, 'success');
      }
    } catch (e) {
      console.error('儲存設定失敗', e);
      setSettings(prev);
      showToast('設定儲存失敗，請稍後再試。', 'error');
    }
    setSavingKey('');
  };

  const activeTone = AI_TONES.find(t => t.key === settings.aiTone) || AI_TONES[0];

  return (
    <div className="h-full overflow-y-auto scrollbar-hide pb-[calc(3.5rem+env(safe-area-inset-bottom,0px)+1rem)]">
      <div className="pt-[env(safe-area-inset-top)] bg-white border-b border-gray-100">
        <div className="px-5 pt-4 pb-3">
          <h1 className="font-display text-xl font-bold text-gray-800">設定</h1>
        </div>
      </div>

      <div className="px-5 pt-4 space-y-4">
        {/* AI Settings */}
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-1">AI 設定</p>
          <div className="card overflow-hidden">
            <div className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles size={14} className="text-secondary" />
                <p className="font-medium text-gray-800 text-sm">AI 寫作風格</p>
              </div>
              <p className="text-xs text-gray-400 mb-3">套用到 AI 對話與報告文字生成</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="AI 寫作風格">
                {AI_TONES.map(tone => (
                  <button
                    key={tone.key}
                    type="button"
                    onClick={() => updateSetting('aiTone', tone.key)}
                    aria-pressed={settings.aiTone === tone.key}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                      settings.aiTone === tone.key
                        ? 'bg-primary text-white'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {tone.label}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-start gap-1.5 text-xs text-gray-500 bg-gray-50 rounded-xl px-3 py-2">
                <Info size={12} className="text-secondary mt-0.5 flex-shrink-0" />
                <span>目前風格：<span className="font-semibold text-gray-700">{activeTone.label}</span>，{activeTone.hint}。</span>
              </div>
            </div>
          </div>
        </div>

        {/* General */}
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-1">一般</p>
          <div className="card overflow-hidden divide-y divide-gray-50">
            <div className="w-full flex items-center gap-3 p-4">
              <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
                <Globe className="text-blue-500" size={18} />
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium text-gray-800">語言</p>
                <p className="text-xs text-gray-400">繁體中文（僅支援此語言）</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4">
              <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center">
                <Bell className="text-amber-500" size={18} />
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium text-gray-800" id="notifications-label">通知</p>
                <p className="text-xs text-gray-400">接收系統與團隊即時通知</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.notifications}
                aria-label="接收通知"
                aria-labelledby="notifications-label"
                disabled={savingKey === 'notifications'}
                onClick={() => updateSetting('notifications', !settings.notifications)}
                className={`w-12 h-7 rounded-full transition-colors relative flex-shrink-0 disabled:opacity-60 ${
                  settings.notifications ? 'bg-primary' : 'bg-gray-200'
                }`}
              >
                <div className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${
                  settings.notifications ? 'left-6' : 'left-1'
                }`} />
              </button>
            </div>
          </div>
        </div>

        {/* Info */}
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-1">關於</p>
          <div className="card overflow-hidden divide-y divide-gray-50">
            {[
              { icon: HelpCircle, color: 'text-purple-500', bg: 'bg-purple-50', label: '幫助中心', modal: 'help' },
              { icon: Shield, color: 'text-green-500', bg: 'bg-green-50', label: '隱私政策', modal: 'privacy' },
            ].map((item) => (
              <button
                key={item.modal}
                type="button"
                onClick={() => setInfoModal(item.modal)}
                className="w-full flex items-center gap-3 p-4 text-left active:bg-gray-50"
                aria-haspopup="dialog"
              >
                <div className={`w-9 h-9 rounded-lg ${item.bg} flex items-center justify-center`}>
                  <item.icon className={item.color} size={18} />
                </div>
                <p className="flex-1 text-sm font-medium text-gray-800">{item.label}</p>
                <ChevronRight size={16} className="text-gray-300" />
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-xs text-gray-300 pb-4">ESG GO v1.0</p>
      </div>

      <InfoModal type={infoModal} onClose={() => setInfoModal(null)} />
    </div>
  );
}
