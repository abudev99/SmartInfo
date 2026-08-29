'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Download, Sparkles, Save, Layers as LayersIcon,
  FileSpreadsheet, FileText, ZoomIn, ZoomOut, Maximize2,
  Palette, Send, RotateCw, ChevronLeft, ChevronRight,
  Lock, ShoppingBag, SlidersHorizontal, X, CheckCircle2, AlertTriangle, XCircle,
  Wand2, Sun, Moon, ArrowLeftRight, Maximize, Minimize,
} from 'lucide-react';
import { useScript } from '@/components/script-provider';
import { useTheme } from '@/components/theme-provider';
import Link from 'next/link';
import {
  TemplateRenderer, HtmlTemplateRenderer,
  DocumentType, BlockType, ZoneType, SizeDimensions,
} from '@smartinfo/template-engine';
import type { HtmlTemplateRendererHandle } from '@smartinfo/template-engine';
import { buildPaymeCheckoutUrl, buildClickCheckoutUrl } from '@/lib/checkout';
import { detectDominantScript } from '@/lib/transliterate';
import { LayersPanel } from '@/components/editor/layers-panel';
import { BlockInspector } from '@/components/editor/block-inspector';
import { DesignPanel } from '@/components/editor/design-panel';
import { SelectionOverlay } from '@/components/editor/selection-overlay';
import { HtmlFormattingToolbar } from '@/components/editor/html-formatting-toolbar';
import { HtmlImageInspector } from '@/components/editor/html-image-inspector';
import { HtmlBackgroundInspector } from '@/components/editor/html-background-inspector';

type RightTab = 'inspector' | 'design';
type EditorToast = { id: string; title: string; description?: string; type?: 'success' | 'error' | 'warning' };

// Batches every translatable field into one /api/translate call, joined by
// this separator and split back apart after. A plain '\n' looked safe (the
// transliteration engine only rewrites Latin/Cyrillic letters) but several
// real `[data-editable="text"]` elements' own textContent already contains
// literal newlines from how the source HTML was authored — joining and
// splitting on '\n' then produces more pieces than fields, so the whole
// batch got silently discarded by the length-mismatch guard. The ASCII
// Record Separator control character never appears in ordinary authored
// text (or gets touched by the letter-only transliteration rules), so it
// can't collide with real content the way '\n' did.
const FIELD_SEPARATOR = '';

function EditorContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const projectId = searchParams.get('project');
  const templateSlug = searchParams.get('template');
  // Set once Save auto-creates a project from a bare template preview (see
  // handleSave) — router.replace() updates the URL, but that's a separate
  // render pass, so this fills the gap on the render where the id first
  // becomes known.
  const [autoCreatedProjectId, setAutoCreatedProjectId] = useState<string | null>(null);
  const activeProjectId = projectId || autoCreatedProjectId;

  const { t, script } = useScript();
  const { resolvedTheme, toggleTheme } = useTheme();

  const [project, setProject] = useState<any>(null);
  const [document, setDocument] = useState<DocumentType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100);

  // Selection / navigation
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [rightTab, setRightTab] = useState<RightTab>('design');

  // AI Modal
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  // Lotin/Kirill confirmation — set once a direction has been guessed
  // (openTranslateConfirm), cleared on cancel or after conversion runs.
  const [translateConfirm, setTranslateConfirm] = useState<{ from: 'latn' | 'cyrl'; to: 'latn' | 'cyrl' } | null>(null);

  const [saving, setSaving] = useState(false);
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isLocked, setIsLocked] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Toasts (replaces jarring alert() popups for save/import/AI feedback)
  const [toasts, setToasts] = useState<EditorToast[]>([]);
  const toastIdRef = useRef(0);
  const pushToast = (toast: Omit<EditorToast, 'id'>) => {
    const id = `toast-${toastIdRef.current++}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 4500);
  };
  const dismissToast = (id: string) => setToasts((prev) => prev.filter((x) => x.id !== id));

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importType, setImportType] = useState<'excel' | 'word' | null>(null);

  // HTML-document editing: the selected `data-editable="image"` element's
  // current width/corner-rounding (null = nothing selected) and the ref
  // used to drive HtmlTemplateRenderer's imperative image/format actions
  // from outside.
  const htmlRendererRef = useRef<HtmlTemplateRendererHandle>(null);
  const [selectedImage, setSelectedImage] = useState<{ width: number; borderRadius: number } | null>(null);
  const imageReplaceInputRef = useRef<HTMLInputElement>(null);
  // Same idea as selectedImage, for background elements (colored card/section
  // backgrounds) — null when nothing's selected.
  const [selectedBgColor, setSelectedBgColor] = useState<string | null>(null);

  // Canvas panning: click-and-drag the empty canvas background to scroll it
  // in any direction, the way an infinite/free-form design canvas (Figma,
  // Google Stitch) does — a plain scrollbar/trackpad-only setup turned out
  // not to be a discoverable or reliable way to reach content wider than the
  // viewport (e.g. after zooming in, or a landscape/wide template).
  const canvasScrollRef = useRef<HTMLDivElement>(null);
  const panStateRef = useRef<{ startX: number; startY: number; scrollLeft: number; scrollTop: number } | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  // Browser Fullscreen API — tracked via the 'fullscreenchange' event
  // (rather than just flipping a flag on click) so the icon/label still
  // update correctly if the user exits with Esc or F11 instead of this
  // button.
  const [isFullscreen, setIsFullscreen] = useState(false);
  useEffect(() => {
    const handler = () => setIsFullscreen(!!window.document.fullscreenElement);
    window.document.addEventListener('fullscreenchange', handler);
    return () => window.document.removeEventListener('fullscreenchange', handler);
  }, []);
  const toggleFullscreen = () => {
    if (window.document.fullscreenElement) {
      window.document.exitFullscreen();
    } else {
      window.document.documentElement.requestFullscreen();
    }
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    // Only start a pan when the mousedown lands on the empty background
    // itself, not on the document/page (or anything on it) — those need
    // their normal click/select/edit behavior undisturbed.
    if (e.target !== e.currentTarget) return;
    const el = canvasScrollRef.current;
    if (!el) return;
    panStateRef.current = { startX: e.clientX, startY: e.clientY, scrollLeft: el.scrollLeft, scrollTop: el.scrollTop };
    setIsPanning(true);
  };

  useEffect(() => {
    if (!isPanning) return;
    const handleMouseMove = (e: MouseEvent) => {
      const el = canvasScrollRef.current;
      const state = panStateRef.current;
      if (!el || !state) return;
      el.scrollLeft = state.scrollLeft - (e.clientX - state.startX);
      el.scrollTop = state.scrollTop - (e.clientY - state.startY);
    };
    const handleMouseUp = () => {
      setIsPanning(false);
      panStateRef.current = null;
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isPanning]);

  const isUnpaid = project && !project.paidAt;

  const startCheckout = (provider: 'PAYME' | 'CLICK') => {
    if (!projectId || !project) return;
    const url = provider === 'PAYME' ? buildPaymeCheckoutUrl(projectId, project.amount) : buildClickCheckoutUrl(projectId, project.amount);
    if (!url) {
      pushToast({
        type: 'error',
        title: t("To'lov tizimi sozlanmagan", 'Тўлов тизими созланмаган'),
        description: `${provider} ${t('hali sozlanmagan. Administratorga murojaat qiling.', 'ҳали созланмаган. Администраторга мурожаат қилинг.')}`,
      });
      return;
    }
    setIsCheckoutOpen(false);
    window.location.href = url;
  };

  useEffect(() => {
    async function load() {
      try {
        if (projectId) {
          const res = await fetch(`/api/projects/${projectId}`);
          const data = await res.json();
          if (!data.ok) throw new Error(data.error?.message || 'Loyihani yuklashda xatolik');

          setProject(data.data);
          if (data.data.content) {
            setDocument(data.data.content);
          }
        } else if (templateSlug) {
          const res = await fetch(`/api/templates`);
          const data = await res.json();
          if (!data.ok) throw new Error('Shablonlarni yuklashda xatolik');
          const tpl = data.data.find((tp: any) => tp.slug === templateSlug);
          if (!tpl) throw new Error('Shablon topilmadi');

          if (tpl.content) {
            setDocument(tpl.content);
          } else {
            setError(t('Ushbu shablon pullik. Iltimos oldin loyiha yarating va xarid qiling.', 'Ушбу шаблон пуллик. Илтимос олдин лойиҳа яратинг ва харид қилинг.'));
          }
        } else {
          setError(t("Loyiha yoki shablon ko'rsatilmagan", 'Лойиҳа ёки шаблон кўрсатилмаган'));
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    // Deferred so React doesn't see a synchronous setState call inside the
    // effect body itself (see react-hooks/set-state-in-effect).
    setTimeout(() => {
      setSelectedBlockId(null);
      setActiveSlideIndex(0);
      setRightTab('design');
      setSelectedImage(null);
      setSelectedBgColor(null);
    }, 0);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, templateSlug]);

  useEffect(() => {
    if (!project?.editableUntil) {
      setTimeout(() => setIsLocked(false), 0);
      return;
    }
    const interval = setInterval(() => {
      const now = Date.now();
      const end = new Date(project.editableUntil).getTime();
      const diff = end - now;
      if (diff <= 0) {
        setTimeLeft(t('Tugagan', 'Тугаган'));
        setIsLocked(true);
        clearInterval(interval);
      } else {
        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        setTimeLeft(`${h}s ${m}d`);
        setIsLocked(false);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [project, t]);

  // Escape deselects the active block / closes the AI dialog.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isAiOpen) {
        setIsAiOpen(false);
        return;
      }
      setSelectedBlockId(null);
      setRightTab('design');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAiOpen]);

  const handleSelectBlock = (id: string) => {
    setSelectedBlockId(id);
    setRightTab('inspector');
  };

  const handleDeselect = () => {
    setSelectedBlockId(null);
    setRightTab('design');
  };

  const handleBlockChange = (blockId: string, updates: Partial<BlockType>) => {
    if (!document) return;
    const newDoc = JSON.parse(JSON.stringify(document)) as DocumentType;
    let found = false;

    const applyToZones = (zones: any[]) => {
      for (const z of zones) {
        for (const b of z.blocks) {
          if (b.id === blockId) {
            Object.assign(b, updates);
            found = true;
          }
        }
      }
    };

    if (newDoc.type === 'document') {
      applyToZones(newDoc.zones);
    } else if (newDoc.type === 'presentation') {
      for (const s of newDoc.slides) {
        applyToZones(s.zones);
      }
    }

    if (found) setDocument(newDoc);
  };

  const handleSave = async () => {
    if (!activeProjectId && !templateSlug) {
      pushToast({ type: 'error', title: t('Saqlab bo\'lmadi', 'Сақлаб бўлмади'), description: t('Saqlash uchun loyiha yoki shablon ko\'rsatilmagan.', 'Сақлаш учун лойиҳа ёки шаблон кўрсатилмаган.') });
      return;
    }
    setSaving(true);
    try {
      let idToSave = activeProjectId;
      if (!idToSave) {
        // Opened as a bare template preview (?template=, no project yet) —
        // create one now instead of refusing, so the first Save click on a
        // template preview "just works" the same way going through
        // "Tahrirlash" first would have.
        const createRes = await fetch('/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ templateSlug }),
        });
        const createData = await createRes.json();
        if (!createData.ok) throw new Error(createData.error?.message || 'Loyiha yaratishda xatolik');
        idToSave = createData.data.id;
        setAutoCreatedProjectId(idToSave);
        setProject(createData.data);
        router.replace(`/editor?project=${idToSave}`);
      }
      const res = await fetch(`/api/projects/${idToSave}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: document }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error?.message || 'Saqlashda xatolik');
      setProject(data.data);
      pushToast({ type: 'success', title: t('Saqlandi', 'Сақланди') });
    } catch (err: any) {
      pushToast({ type: 'error', title: t('Saqlashda xatolik', 'Сақлашда хатолик'), description: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    if (!activeProjectId || !project?.paidAt) {
      pushToast({ type: 'warning', title: t("Eksport qilish uchun avval loyihani saqlang", 'Экспорт қилиш учун аввал лойиҳани сақланг') });
      return;
    }
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/api/projects/${activeProjectId}/export`;
  };

  const triggerImport = (type: 'excel' | 'word') => {
    setImportType(type);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !projectId) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      setLoading(true);
      const res = await fetch(`/api/projects/${projectId}/import`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error?.message || 'Import qilishda xatolik');
      setProject(data.data.project);
      if (data.data.project.content) {
        setDocument(data.data.project.content);
      }
      pushToast({ type: 'success', title: t('Muvaffaqiyatli import qilindi', 'Муваффақиятли импорт қилинди') });
    } catch (err: any) {
      pushToast({ type: 'error', title: t('Import qilishda xatolik', 'Импорт қилишда хатолик'), description: err.message });
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleImageReplaceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    htmlRendererRef.current?.replaceSelectedImage(file);
  };

  const handleImageWidthChange = (percent: number) => {
    setSelectedImage((prev) => (prev ? { ...prev, width: percent } : prev));
    htmlRendererRef.current?.setSelectedImageWidthPercent(percent);
  };

  const handleImageBorderRadiusChange = (percent: number) => {
    setSelectedImage((prev) => (prev ? { ...prev, borderRadius: percent } : prev));
    htmlRendererRef.current?.setSelectedImageBorderRadius(percent);
  };

  const handleImageDeselect = () => {
    setSelectedImage(null);
    htmlRendererRef.current?.clearSelection();
  };

  const handleBackgroundColorChange = (hex: string) => {
    setSelectedBgColor(hex);
    htmlRendererRef.current?.setSelectedBackgroundColor(hex);
  };

  const handleBackgroundDeselect = () => {
    setSelectedBgColor(null);
    htmlRendererRef.current?.clearSelection();
  };

  const getAllZones = (doc: DocumentType): ZoneType[] =>
    doc.type === 'document' ? doc.zones : doc.type === 'presentation' ? doc.slides.flatMap((s) => s.zones) : [];

  // Fills the document's existing text/metric blocks in order from the AI
  // response — there's no per-block mapping from the AI, so this is a
  // best-effort sequential fill (1st text block <- title, 2nd <- text; same
  // idea for the two metrics). Returns false when there was nothing to fill
  // into (e.g. an HTML-type document, which has no block model).
  const applyAiContent = (data: { title?: string; text?: string; metric1?: string; metricLabel1?: string; metric2?: string; metricLabel2?: string }) => {
    if (!document || document.type === 'html') return false;
    const newDoc = JSON.parse(JSON.stringify(document)) as DocumentType;
    const blocks = getAllZones(newDoc).flatMap((z: any) => z.blocks);
    const textBlocks = blocks.filter((b: any) => b.kind === 'text');
    const metricBlocks = blocks.filter((b: any) => b.kind === 'metric');

    const textValues = [data.title, data.text].filter((v): v is string => !!v);
    textBlocks.forEach((b: any, i: number) => {
      if (textValues[i]) b.content = textValues[i];
    });

    const metricValues = [
      { value: data.metric1, label: data.metricLabel1 },
      { value: data.metric2, label: data.metricLabel2 },
    ].filter((m) => m.value);
    metricBlocks.forEach((b: any, i: number) => {
      if (metricValues[i]?.value) {
        b.value = metricValues[i].value;
        if (metricValues[i].label) b.label = metricValues[i].label;
      }
    });

    if (textValues.length === 0 && metricValues.length === 0) return false;
    setDocument(newDoc);
    return true;
  };

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!data.ok) {
        setAiError(data.error?.message || t('AI generatsiyasida xatolik yuz berdi', 'AI генерациясида хатолик юз берди'));
        return;
      }

      const applied = applyAiContent(data.data);
      setIsAiOpen(false);
      setAiPrompt('');
      if (!applied) {
        pushToast({
          type: 'warning',
          title: t('AI kontent yaratildi', 'AI контент яратилди'),
          description: t("Joriy shablonda uni joylashtiradigan matn/ko'rsatkich maydoni topilmadi.", 'Жорий шаблонда уни жойлаштирадиган матн/кўрсаткич майдони топилмади.'),
        });
      }
    } catch (err) {
      setAiError(t('Tarmoq xatoligi yuz berdi', 'Тармоқ хатолиги юз берди'));
    } finally {
      setAiLoading(false);
    }
  };

  // Collects every translatable string currently on the page, without
  // mutating anything — used both to guess the conversion direction (see
  // detectDominantScript) before the confirmation modal opens, and as the
  // actual payload once the user confirms.
  const collectTranslatableText = (): { values: string[]; refs: { blockId: string; field: 'content' | 'label' | 'value' }[] } | null => {
    if (!document) return null;
    if (document.type === 'html') {
      const win = htmlRendererRef.current?.getEditWindow();
      const els = win ? Array.from(win.document.querySelectorAll('[data-editable="text"]')) : [];
      if (!win || els.length === 0) return null;
      return { values: els.map((el) => el.textContent || ''), refs: [] };
    }
    const refs: { blockId: string; field: 'content' | 'label' | 'value' }[] = [];
    const values: string[] = [];
    for (const zone of getAllZones(document)) {
      for (const block of zone.blocks) {
        if (block.kind === 'text') {
          refs.push({ blockId: block.id, field: 'content' });
          values.push(block.content);
        } else if (block.kind === 'metric') {
          refs.push({ blockId: block.id, field: 'label' });
          values.push(block.label);
          refs.push({ blockId: block.id, field: 'value' });
          values.push(block.value);
        }
      }
    }
    return { values, refs };
  };

  // Opens the confirmation modal instead of converting immediately — the
  // direction shown/used is guessed from the document's own current text
  // (detectDominantScript), not the site UI's separate Lotin/Kirill display
  // toggle (`script`), which has no necessary relationship to what script a
  // given template's own content actually happens to be written in.
  const openTranslateConfirm = () => {
    const collected = collectTranslatableText();
    if (!collected || collected.values.every((v) => !v.trim())) return;
    const from = detectDominantScript(collected.values.join(' '));
    setTranslateConfirm({ from, to: from === 'cyrl' ? 'latn' : 'cyrl' });
  };

  const runScriptConversion = async (targetScript: 'latn' | 'cyrl') => {
    if (!document) return;

    if (document.type === 'html') {
      // Kept entirely separate from the block-based path below, in
      // particular never touching the page-wide `loading` state: that flag
      // gates the top-level "if (loading) return <spinner>" render, which
      // would unmount the editor (iframe included) the moment it flips on.
      // This branch captures live references into that iframe's DOM before
      // its one `await`, and setLoading(true)/false around that await was
      // exactly what used to unmount-and-remount the iframe mid-flight,
      // detaching those references — the fetch would still succeed, but
      // writing the translated text back into now-detached nodes had no
      // visible effect at all.
      try {
        const win = htmlRendererRef.current?.getEditWindow();
        const els = win ? Array.from(win.document.querySelectorAll('[data-editable="text"]')) : [];
        if (!win || els.length === 0) return;
        const values = els.map((el) => el.textContent || '');
        if (values.every((v) => !v.trim())) return;

        const res = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: values.join(FIELD_SEPARATOR), targetScript }),
        });
        const data = await res.json();
        if (!data.ok || !data.data?.translatedText) return;

        const translated: string[] = data.data.translatedText.split(FIELD_SEPARATOR);
        if (translated.length !== values.length) return;

        els.forEach((el, i) => { el.textContent = translated[i]; });
        htmlRendererRef.current?.commitChanges();
      } catch (e) {
        pushToast({ type: 'error', title: t("Lotin/Kirill almashtirishda xatolik", 'Лотин/Кирилл алмаштиришда хатолик') });
      }
      return;
    }

    try {
      setLoading(true);

      // Only translate the human-readable text fields inside each block —
      // never the whole document as one JSON string. Transliterating the
      // full JSON would also rewrite structural keys and enum values
      // ("kind", "type", "A4", …), silently corrupting the document.
      const refs: { blockId: string; field: 'content' | 'label' | 'value' }[] = [];
      const values: string[] = [];
      for (const zone of getAllZones(document)) {
        for (const block of zone.blocks) {
          if (block.kind === 'text') {
            refs.push({ blockId: block.id, field: 'content' });
            values.push(block.content);
          } else if (block.kind === 'metric') {
            refs.push({ blockId: block.id, field: 'label' });
            values.push(block.label);
            refs.push({ blockId: block.id, field: 'value' });
            values.push(block.value);
          }
        }
      }
      if (values.length === 0) return;

      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: values.join(FIELD_SEPARATOR), targetScript }),
      });
      const data = await res.json();
      if (!data.ok || !data.data?.translatedText) return;

      const translated: string[] = data.data.translatedText.split(FIELD_SEPARATOR);
      if (translated.length !== values.length) return;

      const newDoc = JSON.parse(JSON.stringify(document)) as DocumentType;
      refs.forEach((ref, i) => {
        for (const zone of getAllZones(newDoc)) {
          for (const block of zone.blocks) {
            if (block.id === ref.blockId) {
              (block as any)[ref.field] = translated[i];
            }
          }
        }
      });
      setDocument(newDoc);
    } catch (e) {
      pushToast({ type: 'error', title: t('Tarjima qilishda xatolik', 'Таржима қилишда хатолик') });
    } finally {
      setLoading(false);
    }
  };

  const toggleOrientation = () => {
    if (!document) return;
    const newDoc = JSON.parse(JSON.stringify(document)) as DocumentType;
    newDoc.orientation = newDoc.orientation === 'landscape' ? 'portrait' : 'landscape';
    setDocument(newDoc);
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-surface text-content-subtle text-sm gap-3">
        <div className="w-4 h-4 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
        {t('Yuklanmoqda...', 'Юкланмоқда...')}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center flex-col gap-4 bg-surface">
        <div className="text-rose-500 font-semibold text-sm">{error}</div>
        <Link href="/cabinet" className="px-4 py-2 bg-brand-600 text-white rounded-xl text-sm font-semibold hover:bg-brand-500 transition-colors">
          {t('Ortga qaytish', 'Ортга қайтиш')}
        </Link>
      </div>
    );
  }

  const slides = document?.type === 'presentation' ? document.slides : null;
  const activeSlide = slides ? slides[activeSlideIndex] : null;

  const canvasZones: ZoneType[] =
    !document || isUnpaid
      ? []
      : document.type === 'document'
      ? document.zones
      : document.type === 'presentation'
      ? activeSlide?.zones ?? []
      : [];

  const canvasDocument: DocumentType | null =
    !document
      ? null
      : document.type === 'presentation'
      ? { ...document, slides: activeSlide ? [activeSlide] : [] }
      : document;

  const selectedBlock: BlockType | null = selectedBlockId ? canvasZones.flatMap((z) => z.blocks).find((b) => b.id === selectedBlockId) ?? null : null;

  const sizeClass = (document as any)?.sizeClass as string | undefined;
  const isHtmlDoc = document?.type === 'html';

  const TOAST_STYLES: Record<NonNullable<EditorToast['type']>, { icon: typeof CheckCircle2; border: string; iconColor: string }> = {
    success: { icon: CheckCircle2, border: 'border-l-emerald-500', iconColor: 'text-emerald-500' },
    warning: { icon: AlertTriangle, border: 'border-l-amber-500', iconColor: 'text-amber-500' },
    error: { icon: XCircle, border: 'border-l-rose-500', iconColor: 'text-rose-500' },
  };

  return (
    <div className="flex flex-col h-full w-full bg-surface text-content">
      {/* HEADER */}
      <header className="shrink-0 z-30">
        <div className="flex h-16 items-center justify-between border-b border-border bg-panel px-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white font-black text-xs shrink-0 shadow-lg shadow-brand-600/20">S</span>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-xs text-content truncate max-w-[10rem] sm:max-w-xs leading-tight">
                  {project?.template?.title || project?.name || t('Yangi shablon', 'Янги шаблон')}
                </span>
                <span className="text-[10px] text-content-subtle font-medium truncate">
                  {isHtmlDoc ? 'HTML' : t('Vektor', 'Вектор')} · {sizeClass || 'A4'}
                </span>
              </div>
            </div>

            {timeLeft && (
              <span className={`hidden md:flex items-center gap-1.5 text-[10px] font-bold px-3 py-1.5 rounded-full shrink-0 ${isLocked ? 'bg-rose-500/10 text-rose-500 ring-1 ring-rose-500/20' : 'bg-emerald-500/10 text-emerald-500 ring-1 ring-emerald-500/20'}`}>
                {isLocked && <Lock className="w-2.5 h-2.5" />}
                {isLocked ? t('Tahrirlash yopiq', 'Таҳрирлаш ёпиқ') : `${t('Qolgan vaqt', 'Қолган вақт')}: ${timeLeft}`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 relative shrink-0">
            {isUnpaid && (
              <div className="relative">
                <button
                  onClick={() => setIsCheckoutOpen((v) => !v)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors flex items-center gap-2 shadow-md shadow-emerald-600/20"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{t('Sotib olish', 'Сотиб олиш')}</span>
                </button>
                {isCheckoutOpen && (
                  <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl border border-border bg-panel shadow-2xl shadow-black/20 dark:shadow-black/60 z-30 p-1.5 space-y-0.5">
                    <button onClick={() => startCheckout('PAYME')} className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold text-content hover:bg-overlay transition-colors">
                      {t("Payme orqali to'lash", 'Payme орқали тўлаш')}
                    </button>
                    <button onClick={() => startCheckout('CLICK')} className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold text-content hover:bg-overlay transition-colors">
                      {t("Click orqali to'lash", 'Click орқали тўлаш')}
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={toggleFullscreen}
              title={isFullscreen ? t("To'liq ekrandan chiqish", 'Тўлиқ экрандан чиқиш') : t("To'liq ekran", 'Тўлиқ экран')}
              className="w-9 h-9 rounded-xl hover:bg-overlay text-content-muted hover:text-content flex items-center justify-center transition-colors"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>

            <button
              onClick={toggleTheme}
              title={resolvedTheme === 'dark' ? t("Kungi rejimga o'tish", 'Кунги режимга ўтиш') : t('Tungi rejimga o\'tish', 'Тунги режимга ўтиш')}
              className="w-9 h-9 rounded-xl hover:bg-overlay text-content-muted hover:text-content flex items-center justify-center transition-colors"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            <button
              onClick={handleSave}
              disabled={saving || isLocked || (!activeProjectId && !templateSlug)}
              className="px-4 py-2 rounded-xl bg-overlay-strong hover:bg-overlay-strong text-content font-bold text-xs transition-colors flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? t('Saqlanmoqda...', 'Сақланмоқда...') : t('Saqlash', 'Сақлаш')}</span>
            </button>

            <button
              onClick={handleExport}
              disabled={!project?.paidAt}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-md shadow-brand-600/25 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('Eksport', 'Экспорт')}</span>
            </button>
          </div>
        </div>
        <div className="h-[2px] w-full flex opacity-80">
          <div className="flex-1 bg-brand-600" />
          <div className="flex-1 bg-indigo-600" />
          <div className="flex-1 bg-violet-600" />
          <div className="flex-1 bg-fuchsia-600" />
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT PANEL — content tools + layers/slides */}
        <aside className="flex w-[280px] shrink-0 flex-col border-r border-border bg-panel z-10 overflow-y-auto">
          <div className="p-4 space-y-2.5">
            <button
              onClick={() => setIsAiOpen(true)}
              disabled={isLocked}
              className="w-full group relative overflow-hidden rounded-2xl p-4 text-left transition-transform active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-brand-600 via-indigo-600 to-violet-600 group-hover:opacity-90 transition-opacity" />
              <div className="relative flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Wand2 className="w-4.5 h-4.5 text-white" style={{ width: 18, height: 18 }} />
                </div>
                <div className="min-w-0">
                  <div className="text-white font-bold text-xs">{t("Sun'iy Idrok Yordamchisi", 'Сунъий Идрок ёрдамчиси')}</div>
                  <div className="text-white/70 text-[10px] font-medium mt-0.5">{t('Kontentni AI bilan yarating', 'Контентни AI билан яратинг')}</div>
                </div>
              </div>
            </button>

            <button
              onClick={openTranslateConfirm}
              disabled={isLocked || !document}
              title={t("Matnni Lotin va Kirill alifbosi orasida almashtiradi (tarjima emas)", 'Матнни Лотин ва Кирилл алифбоси орасида алмаштиради (таржима эмас)')}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-border bg-overlay hover:bg-overlay-strong hover:border-border-strong font-semibold text-xs text-content-muted hover:text-content transition-colors disabled:opacity-40"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-violet-500" />
              <span>{t("Lotin / Kirill", 'Лотин / Кирилл')}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => triggerImport('excel')}
                disabled={isLocked}
                className="py-2.5 px-3 rounded-xl border border-border bg-overlay hover:bg-overlay-strong hover:border-border-strong font-semibold text-xs text-content-muted hover:text-content flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
                <span>Excel</span>
              </button>
              <button
                onClick={() => triggerImport('word')}
                disabled={isLocked}
                className="py-2.5 px-3 rounded-xl border border-border bg-overlay hover:bg-overlay-strong hover:border-border-strong font-semibold text-xs text-content-muted hover:text-content flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
              >
                <FileText className="w-3.5 h-3.5 text-brand-500" />
                <span>Word</span>
              </button>
              <input type="file" ref={fileInputRef} className="hidden" accept={importType === 'excel' ? '.xlsx' : '.docx'} onChange={handleFileChange} />
              <input type="file" ref={imageReplaceInputRef} className="hidden" accept="image/*" onChange={handleImageReplaceFileChange} />
            </div>
          </div>

          {document?.type === 'presentation' && slides && slides.length > 1 && (
            <div className="px-4 pb-4">
              <div className="text-[10px] font-bold text-content-subtle uppercase tracking-wider mb-2 px-0.5">{t('Slaydlar', 'Слайдлар')}</div>
              <div className="flex flex-wrap gap-1.5">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setActiveSlideIndex(i);
                      setSelectedBlockId(null);
                    }}
                    className={`w-9 h-9 rounded-xl text-xs font-bold border transition-colors ${
                      i === activeSlideIndex ? 'bg-brand-600 text-white border-brand-600 shadow-md shadow-brand-600/20' : 'bg-transparent text-content-subtle border-border hover:border-brand-500/50 hover:text-content'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>
          )}

          {document?.type === 'html' ? (
            selectedImage !== null ? (
              <>
                <div className="flex items-center gap-1.5 px-4 py-3 border-t border-border">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-content-subtle" />
                  <h2 className="text-[10px] font-bold uppercase tracking-wider text-content-subtle">
                    {t('Rasm xususiyatlari', 'Расм хусусиятлари')}
                  </h2>
                </div>
                <div className="flex-1">
                  <HtmlImageInspector
                    widthPercent={selectedImage.width}
                    onWidthChange={handleImageWidthChange}
                    borderRadiusPercent={selectedImage.borderRadius}
                    onBorderRadiusChange={handleImageBorderRadiusChange}
                    onReplace={() => imageReplaceInputRef.current?.click()}
                    onDeselect={handleImageDeselect}
                    disabled={isLocked}
                    t={t}
                  />
                </div>
              </>
            ) : selectedBgColor !== null ? (
              <>
                <div className="flex items-center gap-1.5 px-4 py-3 border-t border-border">
                  <Palette className="w-3.5 h-3.5 text-content-subtle" />
                  <h2 className="text-[10px] font-bold uppercase tracking-wider text-content-subtle">
                    {t('Fon xususiyatlari', 'Фон хусусиятлари')}
                  </h2>
                </div>
                <div className="flex-1">
                  <HtmlBackgroundInspector
                    color={selectedBgColor}
                    onColorChange={handleBackgroundColorChange}
                    onDeselect={handleBackgroundDeselect}
                    disabled={isLocked}
                    t={t}
                  />
                </div>
              </>
            ) : null
          ) : (
            <>
              <div className="flex items-center gap-1.5 px-4 py-3 border-t border-border">
                <LayersIcon className="w-3.5 h-3.5 text-content-subtle" />
                <h2 className="text-[10px] font-bold uppercase tracking-wider text-content-subtle">
                  {t('Qatlamlar', 'Қатламлар')}
                </h2>
              </div>
              <div className="flex-1">
                {document ? <LayersPanel zones={canvasZones} selectedBlockId={selectedBlockId} onSelect={handleSelectBlock} t={t} /> : null}
              </div>
            </>
          )}
        </aside>

        {/* CENTER CANVAS */}
        <section className="relative flex flex-1 flex-col overflow-hidden bg-canvas">
          <div className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-panel px-4">
            <div className="flex items-center gap-2 text-[10px] font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-brand-600/10 text-brand-600">{sizeClass || 'A4'}</span>
              <button
                onClick={toggleOrientation}
                disabled={isLocked}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-brand-600/10 hover:bg-brand-600/20 text-brand-600 text-xs font-bold transition-colors disabled:opacity-40"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('Aylantirish', 'Айлантириш')}</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              {slides && slides.length > 1 && (
                <div className="flex items-center gap-1 text-xs font-semibold text-content-muted">
                  <button
                    onClick={() => {
                      setActiveSlideIndex((i) => Math.max(0, i - 1));
                      setSelectedBlockId(null);
                    }}
                    disabled={activeSlideIndex === 0}
                    className="p-1.5 rounded-lg hover:bg-overlay disabled:opacity-30"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-[11px] w-10 text-center">
                    {activeSlideIndex + 1}/{slides.length}
                  </span>
                  <button
                    onClick={() => {
                      setActiveSlideIndex((i) => Math.min(slides.length - 1, i + 1));
                      setSelectedBlockId(null);
                    }}
                    disabled={activeSlideIndex === slides.length - 1}
                    className="p-1.5 rounded-lg hover:bg-overlay disabled:opacity-30"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {isLocked && (
            <div className="flex items-center gap-2 bg-amber-500/[0.08] border-b border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-medium px-4 py-2">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>{t('Tahrirlash vaqti tugadi (24 soat). Hujjatni faqat ko\'rish va eksport qilish mumkin.', 'Таҳрирлаш вақти тугади (24 соат). Ҳужжатни фақат кўриш ва экспорт қилиш мумкин.')}</span>
            </div>
          )}

          {isUnpaid && (
            <div className="flex items-center justify-between gap-3 bg-brand-500/[0.08] border-b border-brand-500/20 text-brand-600 dark:text-brand-400 text-xs font-medium px-4 py-2">
              <span className="flex items-center gap-2">
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                {t('Bu sinov ko\'rinishi (suvbelgili). Nusxani ochish uchun sotib oling.', 'Бу синов кўриниши (сувбелгили). Нусхани очиш учун сотиб олинг.')}
              </span>
              <button onClick={() => setIsCheckoutOpen(true)} className="px-3 py-1 rounded-lg bg-brand-600 text-white shrink-0 hover:bg-brand-500 transition-colors font-bold">
                {t('Sotib olish', 'Сотиб олиш')}
              </button>
            </div>
          )}

          {isHtmlDoc && !isUnpaid && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
              <HtmlFormattingToolbar
                disabled={isLocked}
                getWindow={() => htmlRendererRef.current?.getEditWindow() ?? null}
                onAfterFormat={() => htmlRendererRef.current?.commitChanges()}
                t={t}
              />
            </div>
          )}

          <div
            ref={canvasScrollRef}
            className={`flex-1 overflow-auto relative p-12 ${isHtmlDoc ? 'pt-20' : ''}`}
            style={{
              backgroundImage: 'radial-gradient(circle, var(--overlay-strong) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
              cursor: isPanning ? 'grabbing' : 'grab',
            }}
            onMouseDown={handleCanvasMouseDown}
            onClick={(e) => { if (e.target !== e.currentTarget) return; setSelectedBlockId(null); handleImageDeselect(); handleBackgroundDeselect(); }}
          >
            {document || (isUnpaid && projectId) ? (
              // Plain block-level `margin:auto` centering (not flexbox
              // `justify-content:center`) — the flex version has a
              // well-known bug where content wider than the scroll
              // container becomes partially unreachable by horizontal
              // scroll (you can scroll to only one side of the overflow).
              // `w-fit` gives the wrapper a real content-based width so
              // `mx-auto` has something to center; block auto-margins
              // degrade to 0 instead of clipping when the content is wider
              // than the viewport, so both edges stay fully scrollable.
              // (Panning drags this whole scroll container instead, so this
              // still isn't the only way to reach the edges.)
              <div className="mx-auto w-fit pointer-events-none">
                <div style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top left' }} className="transition-transform duration-150 pointer-events-auto">
                  {isUnpaid ? (
                    <img src={`/api/projects/${projectId}/preview`} alt="Preview" className="shadow-[0_25px_70px_rgba(0,0,0,0.35)] dark:shadow-[0_25px_70px_rgba(0,0,0,0.7)] rounded-lg ring-1 ring-black/5 dark:ring-white/10 w-max" suppressHydrationWarning />
                  ) : document?.type === 'html' ? (
                    <div
                      className="shadow-[0_25px_70px_rgba(0,0,0,0.35)] dark:shadow-[0_25px_70px_rgba(0,0,0,0.7)] rounded-lg ring-1 ring-black/5 dark:ring-white/10 overflow-hidden bg-white"
                      style={{
                        width: `${document.orientation === 'landscape' ? (SizeDimensions[document.sizeClass as string]?.height || 297) : (SizeDimensions[document.sizeClass as string]?.width || 210)}mm`,
                        height: `${document.orientation === 'landscape' ? (SizeDimensions[document.sizeClass as string]?.width || 210) : (SizeDimensions[document.sizeClass as string]?.height || 297)}mm`,
                      }}
                      suppressHydrationWarning
                    >
                      <HtmlTemplateRenderer
                        key={projectId || templateSlug || 'blank'}
                        ref={htmlRendererRef}
                        document={document as any}
                        mode="edit"
                        onChange={(newHtml) => {
                          const newDoc = JSON.parse(JSON.stringify(document));
                          newDoc.html = newHtml;
                          setDocument(newDoc);
                        }}
                        onSelectImage={(info) => setSelectedImage(info ? { width: info.widthPercent, borderRadius: info.borderRadiusPercent } : null)}
                        onSelectBackground={setSelectedBgColor}
                      />
                    </div>
                  ) : canvasDocument?.type === 'document' || canvasDocument?.type === 'presentation' ? (
                    <div className="relative shadow-[0_25px_70px_rgba(0,0,0,0.35)] dark:shadow-[0_25px_70px_rgba(0,0,0,0.7)] rounded-lg ring-1 ring-black/5 dark:ring-white/10 overflow-hidden bg-white w-max" suppressHydrationWarning onClick={(e) => e.stopPropagation()}>
                      <TemplateRenderer document={canvasDocument} mode="edit" />
                      <SelectionOverlay zones={canvasZones} selectedBlockId={selectedBlockId} onSelect={handleSelectBlock} />
                    </div>
                  ) : document ? (
                    // Legacy/malformed content with no recognizable `type` — render
                    // an explicit message instead of silently showing an empty
                    // canvas with zero indication anything is wrong.
                    <div className="shadow-[0_25px_70px_rgba(0,0,0,0.35)] dark:shadow-[0_25px_70px_rgba(0,0,0,0.7)] rounded-lg bg-white p-10 text-center text-xs text-rose-600 font-bold max-w-sm">
                      {t(
                        "Ushbu loyiha mazmuni noto'g'ri yoki eskirgan formatda. Iltimos, administratorga murojaat qiling.",
                        'Ушбу лойиҳа мазмуни нотўғри ёки эскирган форматда. Илтимос, администраторга мурожаат қилинг.'
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-2xl border border-border bg-panel/95 backdrop-blur-xl p-1.5 shadow-2xl shadow-black/20 dark:shadow-black/60 z-20">
            <button onClick={() => setZoom(Math.max(25, zoom - 5))} className="p-2 rounded-xl text-content-muted hover:text-content hover:bg-overlay transition-colors">
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="w-12 text-center font-mono text-xs font-bold text-content-muted">{zoom}%</span>
            <button onClick={() => setZoom(Math.min(200, zoom + 5))} className="p-2 rounded-xl text-content-muted hover:text-content hover:bg-overlay transition-colors">
              <ZoomIn className="w-4 h-4" />
            </button>
            <button onClick={() => setZoom(100)} className="p-2 rounded-xl text-content-muted hover:text-content hover:bg-overlay border-l border-border ml-1 transition-colors">
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* RIGHT PANEL — selected block inspector / design. HTML documents
            manage design/colors and image editing from the left panel
            instead (see above), so this whole panel is vector-doc only. */}
        {document && document.type !== 'html' && (
          <aside className="flex w-[280px] shrink-0 flex-col border-l border-border bg-panel z-10">
            <div className="flex gap-1 p-2 border-b border-border shrink-0">
              <button
                onClick={() => selectedBlock && setRightTab('inspector')}
                disabled={!selectedBlock}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
                  rightTab === 'inspector' && selectedBlock ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20' : 'text-content-subtle hover:text-content hover:bg-overlay'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3" />
                {t('Xususiyatlar', 'Хусусиятлар')}
              </button>
              <button
                onClick={handleDeselect}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-colors ${
                  rightTab === 'design' ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20' : 'text-content-subtle hover:text-content hover:bg-overlay'
                }`}
              >
                <Palette className="w-3 h-3" />
                {t('Dizayn', 'Дизайн')}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {rightTab === 'inspector' && selectedBlock ? (
                <BlockInspector block={selectedBlock} onChange={(updates) => handleBlockChange(selectedBlock.id, updates)} onDeselect={handleDeselect} t={t} disabled={isLocked} />
              ) : (
                <DesignPanel document={document} onChange={setDocument} t={t} disabled={isLocked} />
              )}
            </div>
          </aside>
        )}
      </div>

      {/* AI Modal (local — kept independent of the shared portal-based Dialog
          component so it always matches the editor's own chrome/theming) */}
      {isAiOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 dark:bg-black/70 backdrop-blur-sm" onClick={() => setIsAiOpen(false)} />
          <div className="relative w-full max-w-md bg-panel border border-border rounded-2xl shadow-2xl shadow-black/20 dark:shadow-black/60">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-2.5 text-content font-bold text-sm">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-brand-600 to-violet-600 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 text-white" />
                </div>
                {t("Sun'iy Idrok Yordamchisi", 'Сунъий Идрок ёрдамчиси')}
              </div>
              <button onClick={() => setIsAiOpen(false)} className="p-1.5 rounded-lg text-content-subtle hover:text-content hover:bg-overlay transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-content-muted leading-relaxed">
                {t(
                  "Nima haqida yozish kerakligini tasvirlab bering — natija hujjatdagi matn va ko'rsatkich bloklariga avtomatik joylanadi.",
                  'Нима ҳақида ёзиш кераклигини тасвирлаб беринг — натижа ҳужжатдаги матн ва кўрсаткич блокларига автоматик жойланади.'
                )}
              </p>
              <textarea
                autoFocus
                rows={4}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder={t('Prompt kiriting...', 'Промпт киритинг...')}
                className="w-full p-3 rounded-xl border border-border bg-surface text-xs text-content outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 transition-colors"
              />
              {aiError && <div className="text-xs text-rose-500 font-medium bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">{aiError}</div>}
            </div>
            <div className="flex justify-end gap-2 px-5 py-4 border-t border-border">
              <button onClick={() => setIsAiOpen(false)} className="px-3.5 py-2 rounded-xl bg-overlay-strong hover:bg-overlay-strong text-xs font-bold text-content transition-colors">
                {t('Bekor qilish', 'Бекор қилиш')}
              </button>
              <button
                onClick={handleAiGenerate}
                disabled={aiLoading || !aiPrompt.trim()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-violet-600 text-xs font-bold text-white hover:opacity-90 disabled:opacity-40 transition-opacity flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                {aiLoading ? t('Yaratilmoqda...', 'Яратилмоқда...') : t('Generatsiya', 'Генерация')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lotin/Kirill confirmation — direction is pre-filled from
          openTranslateConfirm's detection, not asked here; this only
          confirms going through with it. */}
      {translateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 dark:bg-black/70 backdrop-blur-sm" onClick={() => setTranslateConfirm(null)} />
          <div className="relative w-full max-w-sm bg-panel border border-border rounded-2xl shadow-2xl shadow-black/20 dark:shadow-black/60 p-5 space-y-4">
            <div className="flex items-center gap-2.5 text-content font-bold text-sm">
              <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center shrink-0">
                <ArrowLeftRight className="w-3.5 h-3.5 text-violet-500" />
              </div>
              {t("Alifboni almashtirish", 'Алифбони алмаштириш')}
            </div>
            <p className="text-xs text-content-muted leading-relaxed">
              {translateConfirm.from === 'latn'
                ? t(
                    "Ushbu qolipdagi barcha matnlar Lotin alifbosidan Kirill alifbosiga o'zgartiriladi. Davom etasizmi?",
                    'Ушбу қолипдаги барча матнлар Лотин алифбосидан Кирилл алифбосига ўзгартирилади. Давом этасизми?'
                  )
                : t(
                    "Ushbu qolipdagi barcha matnlar Kirill alifbosidan Lotin alifbosiga o'zgartiriladi. Davom etasizmi?",
                    'Ушбу қолипдаги барча матнлар Кирилл алифбосидан Лотин алифбосига ўзгартирилади. Давом этасизми?'
                  )}
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setTranslateConfirm(null)} className="px-3.5 py-2 rounded-xl bg-overlay-strong hover:bg-overlay-strong text-xs font-bold text-content transition-colors">
                {t("Yo'q", 'Йўқ')}
              </button>
              <button
                onClick={() => {
                  const to = translateConfirm.to;
                  setTranslateConfirm(null);
                  runScriptConversion(to);
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-violet-600 text-xs font-bold text-white hover:opacity-90 transition-opacity"
              >
                {t('Ha', 'Ҳа')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 w-full max-w-xs">
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type || 'success'];
          const Icon = style.icon;
          return (
            <div key={toast.id} className={`bg-panel border border-border ${style.border} border-l-2 rounded-xl shadow-2xl shadow-black/20 dark:shadow-black/50 p-3 flex items-start gap-2.5 animate-in slide-in-from-right duration-200`}>
              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${style.iconColor}`} />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-content">{toast.title}</div>
                {toast.description && <div className="text-[11px] text-content-muted mt-0.5 leading-relaxed">{toast.description}</div>}
              </div>
              <button onClick={() => dismissToast(toast.id)} className="text-content-subtle hover:text-content transition-colors shrink-0">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center bg-surface text-content-subtle text-sm">Yuklanmoqda...</div>}>
      <EditorContent />
    </Suspense>
  );
}
