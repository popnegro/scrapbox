import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Compass, 
  History, 
  Settings, 
  Download, 
  Sparkles, 
  AlertCircle, 
  Loader2,
  FileJson,
  FileText,
  Table,
  Plus,
  Trash2,
  ExternalLink,
  Facebook,
  Linkedin,
  Instagram,
  Search,
  CheckCircle2,
  Brain,
  Tag,
  Briefcase,
  TrendingUp,
  Database,
  RefreshCw,
  Zap,
  User,
  Layers,
  ArrowRight,
  HelpCircle,
  Code,
  ChevronRight,
  BarChart2,
  Menu,
  X
} from "lucide-react";
import { Platform, IntegrationStatus, ScrapkitRun } from "./types";
import { jsPDF } from "jspdf";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from "recharts";

export default function App() {
  const [showDashboard, setShowDashboard] = useState<boolean>(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [mobileLandingMenuOpen, setMobileLandingMenuOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"dashboard" | "trigger" | "history" | "status" | "compare">("dashboard");
  const [query, setQuery] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(["google", "instagram"]);
  const [customGoal, setCustomGoal] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [forceUpdate, setForceUpdate] = useState<boolean>(false);
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dashboardTagFilter, setDashboardTagFilter] = useState<string | null>(null);

  // Real-time URL validation
  const urlRegex = /^(https?:\/\/)?([a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,6}(\/.*)?$/;
  const isUrlValid = targetUrl.trim() === "" || urlRegex.test(targetUrl.trim());

  // Platform combination rules:
  // 1. Must select at least one platform.
  // 2. If "crawler" is selected, the targetUrl must be non-empty and valid.
  const isCrawlerSelected = selectedPlatforms.includes("crawler");
  const isTargetUrlConfiguredForCrawler = isCrawlerSelected ? (targetUrl.trim() !== "" && isUrlValid) : true;
  const isPlatformSelectionValid = selectedPlatforms.length > 0 && isTargetUrlConfiguredForCrawler;
  
  // Total form validity
  const isFormValid = !!query.trim() && isPlatformSelectionValid && isUrlValid;
  
  // Real-time integration check state
  const [integrations, setIntegrations] = useState<IntegrationStatus>({
    googleCse: false,
    apify: false,
    groq: false,
    mongodb: false,
    supabase: false,
    gemini: true,
    ollama: false
  });
  
  const [runs, setRuns] = useState<ScrapkitRun[]>([]);
  const [selectedRun, setSelectedRun] = useState<ScrapkitRun | null>(null);

  // Landing Page Interactive Simulator States
  const [simQuery, setSimQuery] = useState("Análisis Competitivo Inteligente");
  const [simPlatform, setSimPlatform] = useState<Platform>("google");
  const [simProgress, setSimProgress] = useState(0);
  const [simStatus, setSimStatus] = useState<"idle" | "running" | "completed">("idle");
  const [simResult, setSimResult] = useState<any>(null);

  // FAQ states
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Fetch status and runs
  const fetchStatusAndRuns = async () => {
    try {
      const statusRes = await fetch("/api/health");
      if (statusRes.ok) {
        const statusData = await statusRes.json();
        setIntegrations(statusData.integrations);
      }
      
      const runsRes = await fetch("/api/runs");
      if (runsRes.ok) {
        const runsData = await runsRes.json();
        setRuns(runsData);
        if (runsData.length > 0 && !selectedRun) {
          setSelectedRun(runsData[0]);
        }
      }
    } catch (err) {
      console.warn("Could not sync with local server endpoints. Using local storage mode.", err);
    }
  };

  useEffect(() => {
    fetchStatusAndRuns();
    // Load runs from localStorage as fallback
    const localRuns = localStorage.getItem("scrapkit_runs");
    if (localRuns) {
      try {
        const parsed = JSON.parse(localRuns);
        setRuns(prev => prev.length > 0 ? prev : parsed);
        if (parsed.length > 0 && !selectedRun) {
          setSelectedRun(parsed[0]);
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Trigger Landing Page Simulator
  const handleSimulate = () => {
    setSimStatus("running");
    setSimProgress(15);
    const interval = setInterval(() => {
      setSimProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setSimStatus("completed");
          setSimResult({
            sentiment: "positive",
            keyTakeaways: [
              "Alta penetración de flujos de automatización táctica en consultoría corporativa.",
              "Creciente necesidad de auditoría de datos en comités de toma de decisiones.",
              "Canales públicos de información (OSINT) aceleran la captura de señales estratégicas."
            ],
            opportunities: [
              "Adoptar infraestructura elástica para centralizar reportes de mercado competitivos.",
              "Sustituir muestreos manuales por auditorías predictivas continuas."
            ]
          });
          return 100;
        }
        return prev + 17;
      });
    }, 350);
  };

  const handleTriggerRun = async () => {
    if (!query.trim()) {
      setError("Por favor ingrese un término de búsqueda o cuenta de destino.");
      return;
    }
    if (selectedPlatforms.length === 0) {
      setError("Por favor seleccione al menos una plataforma de destino.");
      return;
    }
    if (isCrawlerSelected && !targetUrl.trim()) {
      setError("El canal de rastreo directo requiere que ingrese un sitio web objetivo.");
      return;
    }
    if (!isUrlValid) {
      setError("Por favor proporcione una URL con formato válido.");
      return;
    }
    
    setIsExtracting(true);
    setError(null);
    
    // Create pre-run log item
    const tempRunId = `run-${Date.now()}`;
    const newRun: ScrapkitRun = {
      id: tempRunId,
      query,
      platforms: selectedPlatforms,
      customGoal,
      targetUrl,
      status: "running",
      results: selectedPlatforms.map(p => ({ platform: p, status: "skipped", data: null })),
      timestamp: new Date().toISOString()
    };
    
    setRuns(prev => [newRun, ...prev]);
    setSelectedRun(newRun);
    setActiveTab("history");

    try {
      const response = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          platforms: selectedPlatforms,
          customGoal,
          targetUrl,
          forceUpdate
        })
      });
      
      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }
      
      const finalizedRun: ScrapkitRun = await response.json();
      
      // Update local states
      setRuns(prev => prev.map(r => r.id === tempRunId ? finalizedRun : r));
      setSelectedRun(finalizedRun);
      
      // Save to local storage backup
      const currentLocalRuns = localStorage.getItem("scrapkit_runs");
      let updatedLocal: ScrapkitRun[] = [];
      if (currentLocalRuns) {
        try {
          updatedLocal = [finalizedRun, ...JSON.parse(currentLocalRuns)];
        } catch {
          updatedLocal = [finalizedRun];
        }
      } else {
        updatedLocal = [finalizedRun];
      }
      localStorage.setItem("scrapkit_runs", JSON.stringify(updatedLocal));
      
      // Reset form
      setQuery("");
      setCustomGoal("");
      setTargetUrl("");
      setForceUpdate(false);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Error al ejecutar el pipeline de extracción.");
      // Set run status to failed
      setRuns(prev => prev.map(r => r.id === tempRunId ? { ...r, status: "failed" } : r));
    } finally {
      setIsExtracting(false);
    }
  };

  const deleteRun = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = runs.filter(r => r.id !== id);
    setRuns(updated);
    localStorage.setItem("scrapkit_runs", JSON.stringify(updated));
    if (selectedRun?.id === id) {
      setSelectedRun(updated[0] || null);
    }
  };

  const downloadJSON = (run: ScrapkitRun) => {
    const blob = new Blob([JSON.stringify(run, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reporte_luxus_${run.query.toLowerCase().replace(/\s+/g, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadCSV = (run: ScrapkitRun) => {
    const rows: any[] = [];
    
    run.results.forEach(pr => {
      if (pr.status === "success" && Array.isArray(pr.data)) {
        pr.data.forEach((item: any) => {
          const platform = pr.platform;
          const source_identifier = item.handle || item.title || "N/A";
          const content = item.caption || item.snippet || item.title || "";
          const reference_url = item.url || item.link || "";
          const date_time = item.timestamp || run.timestamp;
          
          rows.push({
            Platform: platform,
            IdentifierTitle: source_identifier,
            ContentSnippet: content,
            URLReference: reference_url,
            Timestamp: date_time
          });
        });
      }
    });

    if (rows.length === 0) {
      alert("No hay datos crudos para exportar en formato CSV.");
      return;
    }

    const escapeCSV = (val: any) => {
      if (val === undefined || val === null) return '""';
      let str = String(val);
      str = str.replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = ["Platform", "Identifier_Title", "Content_Snippet", "URL_Reference", "Timestamp"];
    const csvContent = [
      headers.join(","),
      ...rows.map(row => [
        escapeCSV(row.Platform),
        escapeCSV(row.IdentifierTitle),
        escapeCSV(row.ContentSnippet),
        escapeCSV(row.URLReference),
        escapeCSV(row.Timestamp)
      ].join(","))
    ].join("\n");

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `datos_crudos_luxus_${run.query.toLowerCase().replace(/\s+/g, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPDF = (run: ScrapkitRun) => {
    if (!run.synthesis) return;

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const queryTitle = run.query.toUpperCase();
    const timestampStr = new Date(run.timestamp).toLocaleString("es-ES");

    const PRIMARY = [15, 23, 42];
    const SECONDARY = [71, 85, 105];
    const TEXT = [51, 65, 85];
    const ACCENT = [16, 185, 129];

    let y = 15;
    const pageHeight = doc.internal.pageSize.height;
    const pageWidth = doc.internal.pageSize.width;
    const margin = 15;
    const contentWidth = pageWidth - 2 * margin;

    const drawHeaderFooter = () => {
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(margin, 10, pageWidth - margin, 10);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        "CONFIDENCIAL - SCRAPKIT LUXUS EXECUTIVE PIPELINE",
        margin,
        pageHeight - 10
      );
      doc.text(
        `Generado: ${timestampStr} | Página ${doc.getCurrentPageInfo().pageNumber}`,
        pageWidth - margin,
        pageHeight - 10,
        { align: "right" }
      );
    };

    const checkPageBreak = (neededHeight: number) => {
      if (y + neededHeight > pageHeight - 15) {
        doc.addPage();
        y = 15;
        drawHeaderFooter();
      }
    };

    drawHeaderFooter();
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(SECONDARY[0], SECONDARY[1], SECONDARY[2]);
    doc.text("SCRAPKIT AI LUXUS  •  INTELLIGENCE REPORT", margin, y);
    y += 6;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
    
    // Safety wrap query title if too long
    const wrappedTitle = doc.splitTextToSize(`"${queryTitle}"`, contentWidth);
    wrappedTitle.forEach((line: string) => {
      doc.text(line, margin, y);
      y += 7;
    });
    y += 2;

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.8);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;

    doc.setFillColor(248, 250, 252);
    doc.rect(margin, y, contentWidth, 18, "F");
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(SECONDARY[0], SECONDARY[1], SECONDARY[2]);
    
    doc.text("ID DE CONSULTA:", margin + 4, y + 6);
    doc.text("CANALES AUDITADOS:", margin + 4, y + 12);
    
    doc.text("FECHA Y HORA:", margin + 95, y + 6);
    doc.text("ESTADO DE CACHÉ:", margin + 95, y + 12);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
    doc.text(run.id, margin + 40, y + 6);
    doc.text(run.platforms.join(", ").toUpperCase(), margin + 40, y + 12);
    doc.text(timestampStr, margin + 125, y + 6);
    doc.text(run.isCached ? "SÍ (Sincronización Inteligente 24h)" : "NO (Consulta Directa)", margin + 125, y + 12);
    y += 24;

    checkPageBreak(40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
    doc.text("1. SÍNTESIS EJECUTIVA CONSOLIDADA", margin, y);
    y += 5;

    const summaryLines = doc.splitTextToSize(run.synthesis.summary, contentWidth - 10);
    const boxHeight = summaryLines.length * 5 + 8;
    
    doc.setFillColor(254, 254, 254);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.rect(margin, y, contentWidth, boxHeight, "FD");

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(1.5);
    doc.line(margin, y, margin, y + boxHeight);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
    
    let lineY = y + 6;
    summaryLines.forEach((line: string) => {
      doc.text(line, margin + 5, lineY);
      lineY += 5;
    });
    y += boxHeight + 8;

    checkPageBreak(35);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
    doc.text("2. HALLAZGOS Y SEÑALES CLAVE", margin, y);
    y += 6;

    run.synthesis.keyTakeaways.forEach((takeaway: string) => {
      const itemLines = doc.splitTextToSize(takeaway, contentWidth - 12);
      checkPageBreak(itemLines.length * 4.5 + 4);
      
      doc.setFillColor(15, 23, 42);
      doc.circle(margin + 2, y - 1, 0.8, "F");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(TEXT[0], TEXT[1], TEXT[2]);

      let subLineY = y;
      itemLines.forEach((line: string) => {
        doc.text(line, margin + 6, subLineY);
        subLineY += 4.5;
      });
      y = subLineY + 2;
    });
    y += 6;

    checkPageBreak(35);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
    doc.text("3. OPORTUNIDADES TÁCTICAS PARA COMITÉS", margin, y);
    y += 6;

    run.synthesis.opportunities.forEach((opp: string) => {
      const oppLines = doc.splitTextToSize(opp, contentWidth - 12);
      checkPageBreak(oppLines.length * 4.5 + 4);
      
      doc.setFillColor(79, 70, 229);
      doc.circle(margin + 2, y - 1, 0.8, "F");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(TEXT[0], TEXT[1], TEXT[2]);

      let subLineY = y;
      oppLines.forEach((line: string) => {
        doc.text(line, margin + 6, subLineY);
        subLineY += 4.5;
      });
      y = subLineY + 2;
    });
    y += 6;

    checkPageBreak(30);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
    doc.text("4. MÉTRICAS SINTÉTICAS DE LA AUDITORÍA", margin, y);
    y += 5;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.rect(margin, y, contentWidth, 14, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(SECONDARY[0], SECONDARY[1], SECONDARY[2]);
    doc.text("SENTIMIENTO COLECTIVO:", margin + 4, y + 9);
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(ACCENT[0], ACCENT[1], ACCENT[2]);
    doc.text(run.synthesis.sentiment.toUpperCase(), margin + 50, y + 9);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(SECONDARY[0], SECONDARY[1], SECONDARY[2]);
    doc.text("ETIQUETAS RELEVANTES:", margin + 85, y + 9);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
    doc.text(run.synthesis.tags.map(t => `#${t}`).join("  "), margin + 125, y + 9);

    doc.save(`reporte_ejecutivo_luxus_${run.query.toLowerCase().replace(/\s+/g, "_")}.pdf`);
  };

  const totalRuns = runs.length;
  const completedRuns = runs.filter(r => r.status === "completed").length;
  const totalPlatformsScraped = runs.reduce((acc, r) => acc + (r.status === "completed" ? r.platforms.length : 0), 0);
  const activeTags = Array.from(new Set<string>(runs.flatMap(r => r.synthesis?.tags || []))).slice(0, 10);

  // LANDING PAGE - LIGHT MODE (MINIMAL & SOPHISTICATED SWISS STYLE)
  if (!showDashboard) {
    return (
      <div className="min-h-screen bg-[#FAFAF9] text-slate-900 font-sans selection:bg-indigo-500/10 selection:text-indigo-900">
        
        {/* Navigation Header */}
        <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200/60">
          <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="bg-slate-900 p-2 rounded-lg text-white">
                <Compass size={18} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-bold tracking-tight text-slate-950">Scrapkit AI</span>
                  <span className="text-[9px] bg-slate-100 text-slate-800 border border-slate-200 px-1.5 py-0.5 rounded-full font-medium">by Luxus</span>
                </div>
                <p className="text-[9px] text-slate-500 tracking-wider uppercase font-mono leading-none mt-0.5">Consultoría Estratégica</p>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-8 text-xs font-semibold text-slate-600">
              <a href="#services" className="hover:text-slate-950 transition-colors">Servicios Clave</a>
              <a href="#simulator" className="hover:text-slate-950 transition-colors">Simulador</a>
              <a href="#usecases" className="hover:text-slate-950 transition-colors">Casos de Uso</a>
              <a href="#pricing" className="hover:text-slate-950 transition-colors">Planes</a>
              <a href="#faqs" className="hover:text-slate-950 transition-colors">Preguntas</a>
            </nav>

            <div className="flex items-center gap-2">
              <button 
                onClick={() => setShowDashboard(true)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-3.5 py-2 rounded-lg transition-all"
              >
                Acceso Workspace
              </button>

              <button 
                onClick={() => setMobileLandingMenuOpen(!mobileLandingMenuOpen)}
                className="md:hidden p-2 text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-lg transition-colors"
                title="Menú"
              >
                {mobileLandingMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Landing Dropdown Menu */}
        <AnimatePresence>
          {mobileLandingMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-white border-b border-slate-200 overflow-hidden"
            >
              <div className="px-6 py-4 flex flex-col gap-1.5 text-xs font-semibold text-slate-600">
                <a 
                  href="#services" 
                  onClick={() => setMobileLandingMenuOpen(false)}
                  className="py-2.5 hover:text-slate-950 border-b border-slate-100 transition-colors"
                >
                  Servicios Clave
                </a>
                <a 
                  href="#simulator" 
                  onClick={() => setMobileLandingMenuOpen(false)}
                  className="py-2.5 hover:text-slate-950 border-b border-slate-100 transition-colors"
                >
                  Simulador
                </a>
                <a 
                  href="#usecases" 
                  onClick={() => setMobileLandingMenuOpen(false)}
                  className="py-2.5 hover:text-slate-950 border-b border-slate-100 transition-colors"
                >
                  Casos de Uso
                </a>
                <a 
                  href="#pricing" 
                  onClick={() => setMobileLandingMenuOpen(false)}
                  className="py-2.5 hover:text-slate-950 border-b border-slate-100 transition-colors"
                >
                  Planes
                </a>
                <a 
                  href="#faqs" 
                  onClick={() => setMobileLandingMenuOpen(false)}
                  className="py-2.5 hover:text-slate-950 transition-colors"
                >
                  Preguntas
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* HERO SECTION */}
        <section className="max-w-4xl mx-auto px-6 pt-16 md:pt-24 pb-16 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-stone-100 border border-stone-200/80 text-stone-800 text-xs font-medium rounded-full shadow-sm">
            <Sparkles size={12} className="text-indigo-600" />
            Ecosistema de Consultoría Tecnológica & Auditorías Elásticas
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-950 leading-[1.1] max-w-3xl mx-auto">
            Inteligencia de Mercado <br />
            <span className="text-slate-500 font-bold font-sans">de Nivel Ejecutivo</span>
          </h1>

          <p className="text-slate-600 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Impulsado por <strong>Luxus Consultores</strong>. Transformamos la recolección masiva de datos y el análisis táctico OSINT en reportes listos para comités estratégicos y auditorías de marca corporativas.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <button 
              onClick={() => setShowDashboard(true)}
              className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-6 py-3.5 rounded-lg transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              Comenzar Auditoría <ArrowRight size={14} />
            </button>
            <a 
              href="#simulator"
              className="w-full sm:w-auto bg-white hover:bg-stone-50 border border-stone-200 text-slate-700 font-semibold text-xs px-6 py-3.5 rounded-lg transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              Probar Simulador <Code size={14} />
            </a>
          </div>

          <div className="pt-10 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-2xl mx-auto text-center border-t border-slate-200/60 mt-12">
            <div>
              <p className="text-2xl font-bold text-slate-950 font-mono">4</p>
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Canales OSINT</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-950 font-mono">100%</p>
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Automatizado</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-950 font-mono">Multi-LLM</p>
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Síntesis Inteligente</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-950 font-mono">Luxus</p>
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Respaldado</p>
            </div>
          </div>
        </section>

        {/* INTERACTIVE SIMULATOR */}
        <section id="simulator" className="max-w-4xl mx-auto px-6 py-12 border-t border-slate-200/60">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-stone-50/50">
              <h2 className="text-lg font-bold text-slate-950">Simulador de Auditoría Digital</h2>
              <p className="text-xs text-slate-500">Pruebe cómo el pipeline estructurado de Luxus consolida inteligencia táctica de mercado.</p>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-4 md:col-span-1 border-b md:border-b-0 md:border-r border-slate-100 pb-6 md:pb-0 md:pr-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Eje de Análisis</label>
                  <input 
                    type="text" 
                    value={simQuery}
                    onChange={(e) => setSimQuery(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Canal de Inteligencia</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: "google", label: "Google" },
                      { id: "instagram", label: "Instagram" },
                      { id: "facebook", label: "Facebook" },
                      { id: "linkedin", label: "LinkedIn" }
                    ].map((plat) => (
                      <button
                        key={plat.id}
                        onClick={() => setSimPlatform(plat.id as Platform)}
                        className={`py-1.5 px-2 rounded text-[10px] font-medium border text-center transition-all ${simPlatform === plat.id ? "bg-slate-900 border-slate-900 text-white" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                      >
                        {plat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={handleSimulate}
                  disabled={simStatus === "running"}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs py-2.5 rounded-lg transition-all flex items-center justify-center gap-2"
                >
                  {simStatus === "running" ? (
                    <>
                      <Loader2 className="animate-spin" size={14} />
                      Procesando...
                    </>
                  ) : "Ejecutar Simulación"}
                </button>
              </div>

              <div className="md:col-span-2 flex flex-col justify-between min-h-[200px]">
                {simStatus === "idle" && (
                  <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2 py-8">
                    <Compass size={24} className="text-slate-300 animate-pulse" />
                    <p className="text-xs text-slate-400 font-medium">Configure las variables y presione 'Ejecutar Simulación'</p>
                  </div>
                )}

                {simStatus === "running" && (
                  <div className="space-y-4 py-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span>Consultando Nodos OSINT...</span>
                        <span>{simProgress}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-slate-900 h-full transition-all duration-300" style={{ width: `${simProgress}%` }}></div>
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 space-y-1 bg-stone-50 p-3 rounded border border-stone-200/60">
                      <p>&gt; Estableciendo conexión cifrada con el nodo OSINT...</p>
                      {simProgress > 30 && <p>&gt; Capturando señales públicas del canal {simPlatform}...</p>}
                      {simProgress > 70 && <p>&gt; Procesando síntesis de mercado corporativa...</p>}
                    </div>
                  </div>
                )}

                {simStatus === "completed" && simResult && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <span className="text-[10px] bg-slate-100 text-slate-800 border border-slate-200 px-2 py-0.5 rounded font-bold">SIMULACIÓN COMPLETADA</span>
                      <span className="text-xs text-slate-500">Sentimiento de Mercado: <strong className="text-slate-900">Positivo</strong></span>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Insights Clave:</p>
                        <ul className="list-disc pl-4 text-xs text-slate-600 space-y-1 mt-1 font-medium">
                          {simResult.keyTakeaways.map((take: string, idx: number) => (
                            <li key={idx}>{take}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Oportunidades de Negocio:</p>
                        <ul className="list-disc pl-4 text-xs text-slate-600 space-y-1 mt-1 font-medium">
                          {simResult.opportunities.map((opp: string, idx: number) => (
                            <li key={idx}>{opp}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* SERVICES / BENTO GRID */}
        <section id="services" className="max-w-4xl mx-auto px-6 py-12 border-t border-slate-200/60">
          <div className="text-center space-y-2 mb-10">
            <h2 className="text-2xl font-bold tracking-tight text-slate-950">Servicios Tecnológicos Premium</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">Enfoque Luxus: Soluciones estructuradas que unifican automatización ágil y soberanía de datos.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3">
              <div className="p-2 bg-slate-100 text-slate-800 rounded-lg w-fit">
                <Search size={18} />
              </div>
              <h3 className="text-sm font-bold text-slate-950">Auditoría & Datos (Google Grounding)</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Búsqueda elástica y rastreo en tiempo real a través de Google CSE o Gemini Grounding. Información verídica y verificable sin falsos positivos.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3">
              <div className="p-2 bg-slate-100 text-slate-800 rounded-lg w-fit">
                <Layers size={18} />
              </div>
              <h3 className="text-sm font-bold text-slate-950">Automatización OSINT</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Captura automatizada y estructurada de señales públicas en Facebook, LinkedIn, e Instagram. Eliminación completa de muestreos manuales.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3">
              <div className="p-2 bg-slate-100 text-slate-800 rounded-lg w-fit">
                <Brain size={18} />
              </div>
              <h3 className="text-sm font-bold text-slate-950">Soberanía e Integración LLM</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Orquestación local y nube. Compatibilidad con Gemini, Groq, y Ollama local para asegurar que la información de su comité permanezca privada.
              </p>
            </div>
          </div>
        </section>

        {/* CASOS DE USO / USE CASES */}
        <section id="usecases" className="max-w-4xl mx-auto px-6 py-12 border-t border-slate-200/60">
          <div className="text-center space-y-2 mb-10">
            <h2 className="text-2xl font-bold tracking-tight text-slate-950 font-sans">Casos de Uso Estratégicos</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">Cómo líderes de comités ejecutivos y consultores de Luxus aplican Scrapkit AI para obtener ventajas competitivas.</p>
          </div>

          <div className="space-y-4">
            {[
              {
                title: "Auditoría de Competencia y Monitoreo de Marca",
                desc: "Análisis continuo de lo que dicen tus competidores en canales OSINT y sus propios sitios web. Permite a los directores de marketing anticipar lanzamientos de productos, cambios de precios y giros estratégicos en la narrativa de marca.",
                badge: "Marketing Estratégico",
                icon: TrendingUp,
                color: "bg-indigo-50 text-indigo-700 border-indigo-100",
                bullets: ["Rastreo automático de blogs y comunicados oficiales", "Mapeo de la intensidad de campañas en redes sociales", "Análisis de sentimiento automatizado por IA"]
              },
              {
                title: "Debida Diligencia Corporativa y OSINT Financiero",
                desc: "Investigación ágil y estructurada de nuevos socios, proveedores o adquisiciones potenciales antes de iniciar un comité de inversión. Reduce drásticamente el tiempo de recopilación manual de información dispersa.",
                badge: "Riesgo y Compliance",
                icon: Briefcase,
                color: "bg-emerald-50 text-emerald-700 border-emerald-100",
                bullets: ["Búsqueda elástica de menciones regulatorias", "Consolidación de huella digital de directivos clave", "Detección temprana de noticias adversas y riesgos reputacionales"]
              },
              {
                title: "Búsqueda de Señales de Innovación y Tendencias de Mercado",
                desc: "Identificación de nuevas tendencias de consumo y nichos desatendidos mediante la agregación de conversaciones públicas e informes sectoriales con Gemini Web Grounding.",
                badge: "I+D y Producto",
                icon: Sparkles,
                color: "bg-amber-50 text-amber-800 border-amber-100",
                bullets: ["Identificación de palabras clave emergentes", "Modelado predictivo de aceptación de características de producto", "Análisis de vacíos de mercado frente a la oferta actual"]
              }
            ].map((uc, idx) => (
              <div key={idx} className="bg-white border border-slate-200 p-6 rounded-2xl flex flex-col md:flex-row gap-6 hover:border-slate-350 transition-all shadow-sm">
                <div className="md:w-2/3 space-y-3 text-left">
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className={`text-[9px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border ${uc.color}`}>
                      {uc.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                    <span className="p-1.5 bg-slate-100 rounded-lg text-slate-800">
                      <uc.icon size={14} />
                    </span>
                    {uc.title}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    {uc.desc}
                  </p>
                </div>
                <div className="md:w-1/3 bg-slate-50/50 rounded-xl p-4 border border-slate-100 flex flex-col justify-center text-left">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Entregables Clave:</p>
                  <ul className="space-y-1.5">
                    {uc.bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="text-[10px] text-slate-600 font-semibold flex items-start gap-1.5">
                        <CheckCircle2 size={10} className="text-slate-500 shrink-0 mt-0.5" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* PRICING */}
        <section id="pricing" className="max-w-4xl mx-auto px-6 py-12 border-t border-slate-200/60">
          <div className="text-center space-y-2 mb-10">
            <h2 className="text-2xl font-bold tracking-tight text-slate-950">Planes Corporativos</h2>
            <p className="text-xs text-slate-500">Seleccione el nivel de auditoría y automatización elástica que su organización requiera.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <div className="bg-white border border-slate-200 p-6 rounded-2xl flex flex-col justify-between">
              <div className="space-y-3">
                <span className="text-[10px] bg-slate-100 text-slate-800 border border-slate-200 px-2 py-0.5 rounded font-bold">PLAN PILOTO</span>
                <h4 className="text-2xl font-extrabold text-slate-950">$149<span className="text-xs text-slate-500 font-normal"> / mes</span></h4>
                <p className="text-xs text-slate-500">Para pilotos y validación inicial de procesos.</p>
                <hr className="border-slate-100" />
                <ul className="space-y-2 text-xs text-slate-600">
                  <li className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-indigo-600" /> Pipeline de orquestación inicial</li>
                  <li className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-indigo-600" /> Acceso al simulador estratégico</li>
                  <li className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-indigo-600" /> Reportes descargables en JSON</li>
                </ul>
              </div>
              <button 
                onClick={() => setShowDashboard(true)}
                className="w-full bg-slate-950 hover:bg-slate-800 text-white font-semibold text-xs py-2 rounded-lg mt-6"
              >
                Acceder Piloto
              </button>
            </div>

            <div className="bg-white border-2 border-slate-900 p-6 rounded-2xl flex flex-col justify-between relative shadow-sm">
              <div className="absolute -top-3 right-6 bg-slate-900 text-white font-extrabold text-[9px] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                RECOMENDADO
              </div>
              <div className="space-y-3">
                <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold">ESTRATEGIA ENTERPRISE</span>
                <h4 className="text-2xl font-extrabold text-slate-950">$499<span className="text-xs text-slate-500 font-normal"> / mes</span></h4>
                <p className="text-xs text-slate-500">Para comités ejecutivos y análisis continuo de marca.</p>
                <hr className="border-slate-100" />
                <ul className="space-y-2 text-xs text-slate-600">
                  <li className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-indigo-600" /> Acceso completo a Google CSE Grounding</li>
                  <li className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-indigo-600" /> Integración elástica de Apify Actors</li>
                  <li className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-indigo-600" /> Histórico estructurado persistente</li>
                  <li className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-indigo-600" /> Soporte prioritario 1-on-1 de Luxus</li>
                </ul>
              </div>
              <button 
                onClick={() => setShowDashboard(true)}
                className="w-full bg-slate-900 hover:bg-slate-850 text-white font-semibold text-xs py-2 rounded-lg mt-6"
              >
                Contratar Plan
              </button>
            </div>
          </div>
        </section>

        {/* FAQS */}
        <section id="faqs" className="max-w-4xl mx-auto px-6 py-12 border-t border-slate-200/60">
          <div className="text-center space-y-2 mb-10">
            <h2 className="text-2xl font-bold tracking-tight text-slate-950">Preguntas Frecuentes</h2>
            <p className="text-xs text-slate-500">Respuestas rápidas sobre las capacidades del pipeline tecnológico.</p>
          </div>

          <div className="space-y-2 max-w-xl mx-auto">
            {[
              { q: "¿Requiere credenciales externas obligatorias?", a: "No. Si no se configuran tokens de Apify o Google CSE, el backend recurrirá a un pipeline de Google Search Grounding de Gemini de manera totalmente transparente y gratuita para la demo." },
              { q: "¿Cómo se descargan los reportes consolidados?", a: "Dentro del Workspace Ejecutivo, cada corrida de extracción cuenta con un botón de 'Exportar Reporte' que compila la síntesis estructurada en un archivo JSON local instantáneo." }
            ].map((faq, idx) => (
              <div 
                key={idx}
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="p-4 bg-white border border-slate-200 rounded-xl cursor-pointer hover:border-slate-300 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{faq.q}</span>
                  <HelpCircle size={14} className="text-slate-400" />
                </div>
                {openFaq === idx && (
                  <p className="text-xs text-slate-500 leading-relaxed mt-2 pt-2 border-t border-slate-100">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="border-t border-slate-200 bg-white py-10 px-6">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Compass size={16} className="text-slate-900" />
              <span className="text-xs font-semibold text-slate-500">Scrapkit AI © 2026. Luis Grasso, CTO & Founder.</span>
            </div>
            <div className="flex gap-4 text-xs text-slate-400">
              <a href="#" className="hover:text-slate-900 transition-colors">Términos</a>
              <a href="#" className="hover:text-slate-900 transition-colors">Privacidad</a>
            </div>
          </div>
        </footer>

      </div>
    );
  }

  // WORKSPACE (FULL DASHBOARD VIEW) - LIGHT MODE (ULTRA-CLEAN SWISS STYLE)
  const renderSidebar = (onClose?: () => void) => (
    <div className="flex flex-col h-full justify-between bg-white">
      <div>
        {/* Logo */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-stone-50/50">
          <div className="flex items-center gap-2.5">
            <div className="bg-slate-900 p-2 rounded-lg text-white">
              <Compass size={16} />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-slate-950">Scrapkit AI</span>
              <p className="text-[9px] text-slate-500 uppercase tracking-widest font-mono">Workspace</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button 
              onClick={() => {
                setShowDashboard(false);
                if (onClose) onClose();
              }}
              className="text-[10px] font-bold text-slate-500 hover:text-slate-900 transition-colors border border-slate-200 px-2 py-1 rounded bg-white"
              title="Volver a la Home"
            >
              Salir
            </button>
            {onClose && (
              <button 
                onClick={onClose}
                className="lg:hidden p-1 text-slate-400 hover:text-slate-700 transition-colors border border-slate-200 px-1.5 py-1 rounded bg-white"
                title="Cerrar menú"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1">
          <button 
            onClick={() => { setActiveTab("dashboard"); if (onClose) onClose(); }}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${activeTab === "dashboard" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}
          >
            <TrendingUp size={14} />
            Panel de Control
          </button>
          <button 
            onClick={() => { setActiveTab("trigger"); setError(null); if (onClose) onClose(); }}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${activeTab === "trigger" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}
          >
            <Zap size={14} />
            Iniciar Auditoría
          </button>
          <button 
            onClick={() => { setActiveTab("history"); if (onClose) onClose(); }}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${activeTab === "history" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}
          >
            <History size={14} />
            Historial de Corridas
            {runs.length > 0 && (
              <span className="ml-auto bg-slate-100 text-slate-700 text-[10px] px-1.5 py-0.5 rounded font-mono border border-slate-200/80">
                {runs.length}
              </span>
            )}
          </button>
          <button 
            onClick={() => { setActiveTab("compare"); if (onClose) onClose(); }}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${activeTab === "compare" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}
          >
            <BarChart2 size={14} />
            Análisis Comparativo
          </button>
          <button 
            onClick={() => { setActiveTab("status"); if (onClose) onClose(); }}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${activeTab === "status" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}
          >
            <Database size={14} />
            Configuración de Claves
          </button>
        </nav>
      </div>

      {/* User Card */}
      <div className="p-4 border-t border-slate-200 bg-stone-50/50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-bold">
            <User size={14} />
          </div>
          <div className="overflow-hidden col-span-1">
            <p className="text-xs font-bold text-slate-900 truncate max-w-[100px]">Luis Grasso</p>
            <p className="text-[9px] text-slate-500 truncate font-medium">CTO & Founder</p>
          </div>
          <button 
            onClick={fetchStatusAndRuns}
            className="ml-auto p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 transition-colors border border-slate-200 bg-white"
            title="Sincronizar"
          >
            <RefreshCw size={10} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#F9FAF9] text-slate-900 font-sans overflow-hidden relative">
      
      {/* Mobile sidebar overlay & drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <>
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-black z-40 lg:hidden"
            />
            {/* Drawer */}
            <motion.aside 
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 bottom-0 left-0 w-64 bg-white border-r border-slate-200 z-50 lg:hidden flex flex-col justify-between"
            >
              {renderSidebar(() => setMobileSidebarOpen(false))}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar navigation */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-r border-slate-200 justify-between shrink-0 h-full">
        {renderSidebar()}
      </aside>

      {/* Main Container */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Top bar */}
        <header className="h-14 border-b border-slate-200 bg-white flex items-center justify-between px-4 sm:px-6 z-10">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg bg-white"
              title="Abrir menú de navegación"
            >
              <Menu size={16} />
            </button>
            <h2 className="text-xs font-bold tracking-wider uppercase text-slate-500 truncate max-w-[180px] sm:max-w-none">
              {activeTab === "dashboard" && "Resumen Táctico de Operaciones"}
              {activeTab === "trigger" && "Configurar Nueva Auditoría"}
              {activeTab === "history" && "Informes de Inteligencia"}
              {activeTab === "compare" && "Panel de Análisis Comparativo de Marcas"}
              {activeTab === "status" && "Estado de Integraciones del Servidor"}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex h-1.5 w-1.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
            </span>
            <span className="text-[10px] text-slate-400 font-semibold uppercase">Sandbox Activo</span>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            
            {/* Tab: Dashboard */}
            {activeTab === "dashboard" && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Executive Banner */}
                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded border border-indigo-100">
                    <Sparkles size={10} />
                    Pipeline AI Activo sin Credenciales
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Workspace de Auditoría y Control de Mercado</h3>
                  <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
                    Obtenga reportes ejecutivos en tiempo real. Este panel le permite configurar búsquedas avanzadas en múltiples plataformas digitales para sintetizar la opinión y presencia de su marca en comités ejecutivos.
                  </p>
                  <button 
                    onClick={() => setActiveTab("trigger")}
                    className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    <Plus size={14} />
                    Configurar Nueva Auditoría
                  </button>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="p-4 bg-white border border-slate-200 rounded-xl flex items-center justify-between shadow-sm">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Auditorías Ejecutadas</span>
                      <span className="block text-2xl font-extrabold text-slate-950 font-mono mt-1">{totalRuns}</span>
                      <span className="text-[9px] text-slate-400 font-medium">Historial en caché local</span>
                    </div>
                    <div className="p-2.5 bg-slate-50 text-slate-700 border border-slate-100 rounded-xl">
                      <History size={16} />
                    </div>
                  </div>
                  <div className="p-4 bg-white border border-slate-200 rounded-xl flex items-center justify-between shadow-sm">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Completadas con Éxito</span>
                      <span className="block text-2xl font-extrabold text-emerald-600 font-mono mt-1">{completedRuns}</span>
                      <span className="text-[9px] text-slate-400 font-medium">Tasa: {totalRuns > 0 ? Math.round((completedRuns / totalRuns) * 100) : 0}% de éxito</span>
                    </div>
                    <div className="p-2.5 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl">
                      <CheckCircle2 size={16} />
                    </div>
                  </div>
                  <div className="p-4 bg-white border border-slate-200 rounded-xl flex items-center justify-between shadow-sm">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Canales Escaneados</span>
                      <span className="block text-2xl font-extrabold text-indigo-600 font-mono mt-1">{totalPlatformsScraped}</span>
                      <span className="text-[9px] text-slate-400 font-medium">Fuentes OSINT y Web</span>
                    </div>
                    <div className="p-2.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl">
                      <Layers size={16} />
                    </div>
                  </div>
                  <div className="p-4 bg-white border border-slate-200 rounded-xl flex items-center justify-between shadow-sm">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Motor de Análisis AI</span>
                      <span className="block text-xs font-bold text-slate-800 mt-2">Gemini Web Grounding</span>
                      <span className="text-[9px] text-emerald-600 font-semibold flex items-center gap-0.5 mt-0.5">Sincronización Activa</span>
                    </div>
                    <div className="p-2.5 bg-amber-50 text-amber-700 border border-amber-100 rounded-xl">
                      <Sparkles size={16} />
                    </div>
                  </div>
                </div>

                {/* Split layout: History list & Compilation */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Recent Runs */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/40">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold uppercase text-slate-500">Últimos Informes Solicitados</h4>
                        {dashboardTagFilter && (
                          <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 text-[9px] font-bold px-2 py-0.5 rounded border border-indigo-100">
                            #{dashboardTagFilter}
                            <button 
                              onClick={() => setDashboardTagFilter(null)}
                              className="hover:text-indigo-900 transition-colors font-bold ml-0.5 text-[10px]"
                            >
                              ×
                            </button>
                          </span>
                        )}
                      </div>
                      
                      {/* Sentiment distribution bar */}
                      {runs.filter(r => r.status === "completed" && r.synthesis).length > 0 && (
                        <div className="w-full sm:w-48 space-y-1">
                          <div className="flex justify-between text-[8px] font-bold text-slate-400 uppercase tracking-wider">
                            <span>Balance de Sentimiento Colectivo</span>
                            <span>{Math.round((runs.filter(r => r.status === "completed" && r.synthesis?.sentiment === "positive").length / runs.filter(r => r.status === "completed" && r.synthesis).length) * 100)}% Positivo</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 flex overflow-hidden">
                            {(() => {
                              const completed = runs.filter(r => r.status === "completed" && r.synthesis);
                              const totalCompleted = completed.length;
                              const positivePct = Math.round((completed.filter(r => r.synthesis?.sentiment === "positive").length / totalCompleted) * 100);
                              const negativePct = Math.round((completed.filter(r => r.synthesis?.sentiment === "negative").length / totalCompleted) * 100);
                              const neutralPct = 100 - positivePct - negativePct;
                              return (
                                <>
                                  {positivePct > 0 && <div style={{ width: `${positivePct}%` }} className="h-full bg-emerald-500" title="Positivo" />}
                                  {neutralPct > 0 && <div style={{ width: `${neutralPct}%` }} className="h-full bg-amber-400" title="Neutro / Mixto" />}
                                  {negativePct > 0 && <div style={{ width: `${negativePct}%` }} className="h-full bg-red-500" title="Negativo" />}
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      )}
                    </div>

                    {runs.length === 0 ? (
                      <div className="p-8 text-center bg-white border border-slate-200 rounded-xl">
                        <AlertCircle size={18} className="mx-auto text-slate-300 mb-2" />
                        <p className="text-xs text-slate-400">No se registran auditorías anteriores en la caché local.</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {(() => {
                          const filtered = runs.filter(run => !dashboardTagFilter || (run.synthesis?.tags || []).some(t => t.toLowerCase() === dashboardTagFilter.toLowerCase()));
                          if (filtered.length === 0) {
                            return (
                              <div className="p-8 text-center bg-white border border-slate-200 rounded-xl">
                                <AlertCircle size={18} className="mx-auto text-slate-300 mb-2" />
                                <p className="text-xs text-slate-400">No hay informes que coincidan con la etiqueta "#{dashboardTagFilter}".</p>
                              </div>
                            );
                          }
                          return filtered.slice(0, 5).map((run) => (
                            <div 
                              key={run.id}
                              onClick={() => { setSelectedRun(run); setActiveTab("history"); }}
                              className="p-3.5 bg-white hover:bg-stone-50/50 border border-slate-200 rounded-xl flex items-center justify-between cursor-pointer transition-all hover:border-slate-300"
                            >
                              <div className="space-y-1 min-w-0 pr-3">
                                <span className="text-[9px] font-mono text-slate-400">{run.id}</span>
                                <p className="text-xs font-bold text-slate-900 truncate">"{run.query}"</p>
                                <div className="flex flex-wrap gap-1">
                                  {run.platforms.map(p => (
                                    <span key={p} className="text-[8px] bg-slate-50 text-slate-600 px-1.5 py-0.2 rounded capitalize border border-slate-200/40 font-semibold">
                                      {p}
                                    </span>
                                  ))}
                                  {(run.synthesis?.tags || []).slice(0, 2).map(tag => (
                                    <span key={tag} className="text-[8px] bg-indigo-50/50 text-indigo-700 px-1.5 py-0.2 rounded border border-indigo-100/30">
                                      #{tag}
                                    </span>
                                  ))}
                                </div>
                              </div>
                              <div className="text-right flex flex-col items-end gap-1 shrink-0">
                                <div className="flex gap-1 items-center">
                                  {run.isCached && (
                                    <span className="text-[8px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider font-sans scale-90 origin-right">
                                      Caché
                                    </span>
                                  )}
                                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${run.status === "completed" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : run.status === "running" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
                                    {run.status}
                                  </span>
                                </div>
                                <p className="text-[9px] text-slate-400 mt-0.5">{new Date(run.timestamp).toLocaleDateString()}</p>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    )}
                  </div>

                  {/* Right Tags box & Advisory Guidelines */}
                  <div className="space-y-4">
                    <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-3 shadow-sm">
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold uppercase text-slate-500">Temáticas Recurrentes</h4>
                        <p className="text-[10px] text-slate-400 leading-tight">Palabras claves inferidas por la IA. Haz clic para filtrar las corridas de esta sesión.</p>
                      </div>
                      {activeTags.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">Sin etiquetas compiladas.</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {activeTags.map((tag) => {
                            const isCurrentFilter = dashboardTagFilter?.toLowerCase() === tag.toLowerCase();
                            return (
                              <button 
                                key={tag} 
                                onClick={() => setDashboardTagFilter(isCurrentFilter ? null : tag)}
                                className={`flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full border transition-all cursor-pointer font-semibold ${isCurrentFilter ? "bg-indigo-600 border-indigo-700 text-white shadow-sm" : "bg-stone-100 hover:bg-stone-200 text-slate-700 border-stone-200"}`}
                              >
                                <Tag size={9} />
                                {tag}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Luxus Advisory Guidelines */}
                    <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-3 shadow-sm">
                      <div className="flex items-center gap-1.5 text-slate-900">
                        <Brain size={14} className="text-indigo-600 shrink-0" />
                        <h4 className="text-xs font-bold uppercase">Manual Táctico de Búsqueda</h4>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Sugerencias de Luxus Consultores para optimizar la recopilación y modelado de datos de mercado:
                      </p>
                      <div className="space-y-2 pt-1 text-[10px] text-slate-600 font-medium">
                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                          <span className="font-bold text-slate-800 block mb-0.5">💡 Especifique Entidades Claras</span>
                          Evite términos ambiguos. Use nombres de competidores o marcas comerciales directas para mejorar la exactitud del Web Grounding de Gemini.
                        </div>
                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                          <span className="font-bold text-slate-800 block mb-0.5">🔗 Utilice el Rastreador Objetivo</span>
                          Si selecciona "Canal de Rastreo", ingrese el blog oficial, prensa o sitio web clave del competidor para alimentar el modelo con señales de origen primario.
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </motion.div>
            )}

            {/* Tab: Trigger/Configure Audit */}
            {activeTab === "trigger" && (
              <motion.div 
                key="trigger"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-xl mx-auto"
              >
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-900">Parámetros de la Auditoría</h3>
                    <p className="text-xs text-slate-500">Defina los ejes de búsqueda y canales para recopilar señales de opinión pública.</p>
                  </div>

                  <hr className="border-slate-100" />

                  {/* Query Input */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">1. Término de Búsqueda o Cuenta de Destino</label>
                    <div className="flex gap-2 p-1 bg-white rounded-lg border border-slate-200 focus-within:border-slate-400 transition-all">
                      <div className="flex items-center pl-2 text-slate-400">
                        <Search size={14} />
                      </div>
                      <input 
                        type="text" 
                        placeholder="Ej. 'Tendencias de fintech' o nombre de marca competidora"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="flex-1 bg-transparent border-none outline-none py-1.5 px-1 text-slate-900 placeholder-slate-400 text-xs"
                      />
                    </div>
                  </div>

                  {/* Target Website URL Input (Optional/Crawler source) */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">2. Sitio Web de Competencia o URL Objetivo (Opcional)</label>
                    <div className={`flex gap-2 p-1 bg-white rounded-lg border transition-all ${!isUrlValid ? "border-red-300 focus-within:border-red-500 bg-red-50/10" : "border-slate-200 focus-within:border-slate-400"}`}>
                      <div className={`flex items-center pl-2 ${!isUrlValid ? "text-red-400" : "text-slate-400"}`}>
                        <Layers size={14} />
                      </div>
                      <input 
                        type="text" 
                        placeholder="Ej. 'https://competidor.com/blog' (Habilita el rastreador directo)"
                        value={targetUrl}
                        onChange={(e) => setTargetUrl(e.target.value)}
                        className="flex-1 bg-transparent border-none outline-none py-1.5 px-1 text-slate-900 placeholder-slate-400 text-xs font-medium"
                      />
                    </div>
                    {!isUrlValid && (
                      <p className="text-[10px] text-red-600 font-semibold flex items-center gap-1 mt-1 pl-1">
                        <AlertCircle size={12} className="shrink-0" />
                        Formato de URL inválido (ej: 'competidor.com' o 'https://competidor.com/blog').
                      </p>
                    )}
                    {isCrawlerSelected && !targetUrl.trim() && (
                      <p className="text-[10px] text-amber-600 font-semibold flex items-center gap-1 mt-1 pl-1">
                        <AlertCircle size={12} className="shrink-0" />
                        El canal de rastreador directo requiere que definas la URL objetivo.
                      </p>
                    )}
                    {isCrawlerSelected && targetUrl.trim() && isUrlValid && (
                      <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 mt-1 pl-1">
                        <CheckCircle2 size={12} className="shrink-0" />
                        Rastreador directo configurado para: {targetUrl.trim()}
                      </p>
                    )}
                  </div>

                  {/* Platform selection */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">3. Canales de Recolección</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        { id: "google", label: "Google Web Indexing", icon: Search },
                        { id: "crawler", label: "Direct Website Crawler", icon: Layers },
                        { id: "facebook", label: "Facebook Public", icon: Facebook },
                        { id: "instagram", label: "Instagram Feeds", icon: Instagram },
                        { id: "linkedin", label: "LinkedIn Company Posts", icon: Linkedin }
                      ].map((plat) => {
                        const isSelected = selectedPlatforms.includes(plat.id as Platform);
                        const Icon = plat.icon;
                        return (
                          <button
                            key={plat.id}
                            type="button"
                            onClick={() => {
                              setSelectedPlatforms(prev => 
                                isSelected ? prev.filter(p => p !== plat.id) : [...prev, plat.id as Platform]
                              );
                            }}
                            className={`p-3 rounded-lg border flex items-center gap-2.5 transition-all text-left ${isSelected ? "bg-slate-950 border-slate-950 text-white" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                          >
                            <Icon size={14} />
                            <span className="text-[11px] font-semibold">{plat.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {selectedPlatforms.length === 0 && (
                      <p className="text-[10px] text-red-600 font-semibold flex items-center gap-1 mt-1 pl-1">
                        <AlertCircle size={12} className="shrink-0" />
                        Debe seleccionar al menos un canal de recolección de señales.
                      </p>
                    )}
                  </div>

                  {/* Optional Goal */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">4. Instrucciones de Síntesis Ejecutiva (Opcional)</label>
                    <textarea 
                      placeholder="Ej. 'Analizar puntos débiles del servicio al cliente que reporten los usuarios'"
                      value={customGoal}
                      onChange={(e) => setCustomGoal(e.target.value)}
                      rows={3}
                      className="w-full bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400 transition-all resize-none font-medium"
                    />
                  </div>

                  {/* Sincronización Inteligente & Redundancia Local */}
                  <div className="p-3.5 bg-[#F9FAF9] border border-slate-200 rounded-xl flex items-center justify-between">
                    <div className="space-y-0.5 pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-900">Sincronización Inteligente</span>
                        <span className="text-[8px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider">Caché 24h</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Evita repetir consultas ya analizadas en las últimas 24h para conservar cuotas de las APIs.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={forceUpdate}
                        onChange={(e) => setForceUpdate(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-950"></div>
                      <span className="ml-2 text-[9px] font-bold text-slate-700 whitespace-nowrap uppercase tracking-wider w-8 text-center">
                        {forceUpdate ? "Forzar" : "Normal"}
                      </span>
                    </label>
                  </div>

                  {error && (
                    <div className="flex items-center gap-2 text-red-700 text-xs bg-red-50 p-3 rounded-lg border border-red-200">
                      <AlertCircle size={14} />
                      {error}
                    </div>
                  )}

                  <button 
                    onClick={handleTriggerRun}
                    disabled={isExtracting || !isFormValid}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isExtracting ? (
                      <>
                        <Loader2 className="animate-spin" size={14} />
                        Procesando y Estructurando Reporte...
                      </>
                    ) : (
                      <>
                        <Zap size={14} />
                        {!query.trim() ? (
                          "Escriba un Término de Búsqueda"
                        ) : selectedPlatforms.length === 0 ? (
                          "Seleccione un Canal"
                        ) : isCrawlerSelected && !targetUrl.trim() ? (
                          "Defina la URL del Rastreador"
                        ) : !isUrlValid ? (
                          "Corrija la URL"
                        ) : (
                          "Iniciar Corrida de Auditoría"
                        )}
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}

            {/* Tab: History / Details reports */}
            {activeTab === "history" && (
              <motion.div 
                key="history"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6"
              >
                {/* Left Column (Runs) */}
                <div className={`space-y-3 ${selectedRun ? "hidden lg:block" : "block"}`}>
                  <h3 className="text-xs font-bold uppercase text-slate-500">Historial de Reportes</h3>
                  <div className="space-y-2">
                    {runs.map((run) => (
                      <div 
                        key={run.id}
                        onClick={() => setSelectedRun(run)}
                        className={`p-4 rounded-xl border transition-all cursor-pointer ${selectedRun?.id === run.id ? "bg-white border-slate-900 shadow-sm" : "bg-white border-slate-200 hover:border-slate-300"}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-mono text-slate-400">{run.id}</span>
                          <button 
                            onClick={(e) => deleteRun(run.id, e)}
                            className="text-slate-400 hover:text-red-500 p-1 rounded transition-colors"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 mt-1">"{run.query}"</h4>
                        <div className="flex gap-1 flex-wrap mt-2">
                          {run.platforms.map(p => (
                            <span key={p} className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded capitalize">
                              {p}
                            </span>
                          ))}
                        </div>
                        <div className="flex justify-between items-center mt-3 pt-2 border-t border-slate-100">
                          <span className="text-[9px] text-slate-400">{new Date(run.timestamp).toLocaleDateString()}</span>
                          <div className="flex items-center gap-1.5">
                            {run.isCached && (
                              <span className="text-[8px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider font-sans">
                                Caché
                              </span>
                            )}
                            <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${run.status === "completed" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                              {run.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Column (Details) */}
                <div className={`lg:col-span-2 space-y-4 ${selectedRun ? "block" : "hidden lg:block"}`}>
                  {selectedRun ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-sm">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => setSelectedRun(null)}
                              className="lg:hidden text-[10px] font-bold text-slate-500 hover:text-slate-900 border border-slate-200 px-2 py-1 rounded bg-white transition-colors"
                            >
                              ← Volver
                            </button>
                            <span className="text-[9px] font-mono text-slate-400">DETALLES DEL INFORME</span>
                          </div>
                          <h3 className="text-base font-bold text-slate-900 mt-1">"{selectedRun.query}"</h3>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedRun.status === "completed" && (
                            <>
                              <button 
                                onClick={() => downloadPDF(selectedRun)}
                                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold transition-all shadow-sm"
                                title="Descargar Reporte Ejecutivo en PDF"
                              >
                                <FileText size={12} />
                                PDF Ejecutivo
                              </button>
                              <button 
                                onClick={() => downloadCSV(selectedRun)}
                                className="flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold text-slate-700 transition-colors shadow-sm"
                                title="Descargar Publicaciones Individuales en CSV"
                              >
                                <Table size={12} />
                                CSV Datos Crudos
                              </button>
                            </>
                          )}
                          <button 
                            onClick={() => downloadJSON(selectedRun)}
                            className="flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold text-slate-700 transition-colors shadow-sm"
                            title="Exportar Estructura Completa en JSON"
                          >
                            <FileJson size={12} />
                            JSON
                          </button>
                        </div>
                      </div>

                      {selectedRun.status === "running" ? (
                        <div className="p-10 text-center space-y-3 bg-stone-50/50 rounded-xl border border-stone-100">
                          <Loader2 className="animate-spin text-slate-900 mx-auto" size={24} />
                          <p className="text-xs text-slate-500 font-medium">Ejecutando consultas de mercado cruzadas...</p>
                        </div>
                      ) : selectedRun.status === "failed" ? (
                        <div className="p-10 text-center space-y-3 bg-red-50 rounded-xl border border-red-100 text-red-700">
                          <AlertCircle className="mx-auto" size={24} />
                          <p className="text-xs font-semibold">Ocurrió un error en la recolección táctica de este informe.</p>
                        </div>
                      ) : selectedRun.synthesis ? (
                        <div className="space-y-5">
                          
                          {/* Executive Summary */}
                          <div className="space-y-1.5">
                            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                              <Brain size={12} className="text-slate-800" />
                              Síntesis Ejecutiva Consolidada (AI)
                            </h4>
                            <p className="text-xs text-slate-700 leading-relaxed bg-stone-50 p-4 rounded-xl border border-stone-200/60 font-medium">
                              {selectedRun.synthesis.summary}
                            </p>
                          </div>

                          {/* Takeaways & Opportunities */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            
                            <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2">
                              <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                <CheckCircle2 size={12} className="text-emerald-600" />
                                Hallazgos Clave
                              </h5>
                              <ul className="space-y-1.5 text-xs text-slate-600 font-medium">
                                {selectedRun.synthesis.keyTakeaways.map((takeaway, idx) => (
                                  <li key={idx} className="flex gap-1.5">
                                    <span className="text-slate-400">•</span>
                                    <span>{takeaway}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2">
                              <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                <Briefcase size={12} className="text-indigo-600" />
                                Oportunidades Tácticas
                              </h5>
                              <ul className="space-y-1.5 text-xs text-slate-600 font-medium">
                                {selectedRun.synthesis.opportunities.map((opp, idx) => (
                                  <li key={idx} className="flex gap-1.5">
                                    <span className="text-indigo-500">•</span>
                                    <span>{opp}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                          </div>

                          {/* Sentiment / Tags */}
                          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200/60">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-slate-400 font-bold uppercase">Sentimiento:</span>
                              <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${selectedRun.synthesis.sentiment === "positive" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-200 text-slate-800"}`}>
                                {selectedRun.synthesis.sentiment}
                              </span>
                            </div>
                            <div className="flex gap-1">
                              {selectedRun.synthesis.tags.map(t => (
                                <span key={t} className="text-[9px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-semibold">
                                  #{t}
                                </span>
                              ))}
                            </div>
                          </div>

                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">No se han registrado resultados sintéticos.</p>
                      )}
                    </div>
                  ) : (
                    <div className="p-10 text-center bg-white border border-slate-200 rounded-xl">
                      <Compass size={24} className="mx-auto text-slate-300 mb-2" />
                      <p className="text-xs text-slate-400">Seleccione un informe de la lista para ver su consolidación ejecutiva.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Tab: Compare Brand Reports */}
            {activeTab === "compare" && (
              <motion.div 
                key="compare"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Select brands to compare */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Seleccionar Auditorías</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">Marque dos o más informes pasados para habilitar la matriz de rendimiento comparativo.</p>
                    </div>

                    <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                      {runs.filter(r => r.status === "completed").length === 0 ? (
                        <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl space-y-2">
                          <AlertCircle size={20} className="mx-auto text-slate-300" />
                          <p className="text-xs text-slate-500 font-medium leading-relaxed">
                            No se registran auditorías completadas. Ejecute corridas primero para poder compararlas.
                          </p>
                        </div>
                      ) : (
                        runs.filter(r => r.status === "completed").map((run) => {
                          const isChecked = selectedCompareIds.includes(run.id);
                          return (
                            <div 
                              key={run.id}
                              onClick={() => {
                                setSelectedCompareIds(prev => 
                                  isChecked ? prev.filter(id => id !== run.id) : [...prev, run.id]
                                );
                              }}
                              className={`p-3 border rounded-xl cursor-pointer transition-all flex items-center justify-between ${isChecked ? "bg-slate-50 border-slate-900" : "bg-white hover:bg-stone-50/50 border-slate-200"}`}
                            >
                              <div className="space-y-1 pr-2 min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">"{run.query}"</p>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[8px] font-mono text-slate-400 uppercase">{run.id}</span>
                                  <span className={`text-[8px] px-1 py-0.2 rounded font-bold uppercase ${run.synthesis?.sentiment === "positive" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                                    {run.synthesis?.sentiment || "neutral"}
                                  </span>
                                </div>
                              </div>
                              <input 
                                type="checkbox"
                                checked={isChecked}
                                readOnly
                                className="h-3.5 w-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-950 cursor-pointer"
                              />
                            </div>
                          );
                        })
                      )}
                    </div>

                    {selectedCompareIds.length > 0 && (
                      <button 
                        onClick={() => setSelectedCompareIds([])}
                        className="w-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 py-1.5 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-colors"
                      >
                        Limpiar Selección
                      </button>
                    )}
                  </div>

                  {/* Charts and comparative matrix */}
                  <div className="lg:col-span-2 space-y-6">
                    {selectedCompareIds.length < 2 ? (
                      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center flex flex-col items-center justify-center min-h-[360px] space-y-3">
                        <div className="p-3 bg-slate-50 border border-slate-100 rounded-full text-slate-400">
                          <BarChart2 size={32} />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">Configuración de Matriz de Comparación</h4>
                          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                            Seleccione al menos dos auditorías del panel lateral para modelar la comparación táctica, balances de sentimiento, y co-ocurrencia de temáticas recurrentes.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Summary Metrics of Compared items */}
                        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
                          <div>
                            <span className="text-[9px] font-mono text-slate-400 uppercase">MATRIZ COMPARATIVA</span>
                            <h3 className="text-base font-bold text-slate-900">Análisis Consolidado Multimarcas</h3>
                            <p className="text-xs text-slate-500 leading-normal">
                              Correlación táctica de sentimiento público e inferencia de etiquetas cruzadas.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Chart 1: Sentiment Balance */}
                            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                              <div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Distribución de Sentimiento Estimado</span>
                                <p className="text-[10px] text-slate-500 leading-normal">Frecuencia de señales positivas, neutras y negativas en cada marca.</p>
                              </div>
                              <div className="h-[260px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                  <BarChart data={
                                    runs.filter(r => selectedCompareIds.includes(r.id) && r.status === "completed").map(run => {
                                      const sentiment = run.synthesis?.sentiment || "neutral";
                                      let pos = 33, neu = 34, neg = 33;
                                      if (sentiment === "positive") { pos = 80; neu = 15; neg = 5; }
                                      else if (sentiment === "negative") { pos = 5; neu = 15; neg = 80; }
                                      else if (sentiment === "neutral") { pos = 20; neu = 60; neg = 20; }
                                      else if (sentiment === "mixed") { pos = 45; neu = 10; neg = 45; }

                                      return {
                                        name: run.query,
                                        "Positivo (%)": pos,
                                        "Neutro / Mixto (%)": neu,
                                        "Negativo (%)": neg,
                                      };
                                    })
                                  } margin={{ top: 10, right: 5, left: -25, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={9} tickLine={false} />
                                    <YAxis stroke="#94A3B8" fontSize={9} tickLine={false} />
                                    <Tooltip 
                                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '11px' }}
                                    />
                                    <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '9px', fontWeight: 'bold' }} />
                                    <Bar dataKey="Positivo (%)" stackId="a" fill="#10B981" radius={[0, 0, 0, 0]} />
                                    <Bar dataKey="Neutro / Mixto (%)" stackId="a" fill="#FBBF24" radius={[0, 0, 0, 0]} />
                                    <Bar dataKey="Negativo (%)" stackId="a" fill="#EF4444" radius={[4, 4, 0, 0]} />
                                  </BarChart>
                                </ResponsiveContainer>
                              </div>
                            </div>

                            {/* Chart 2: Tag frequency */}
                            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                              <div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cruces y Co-ocurrencia de Temas</span>
                                <p className="text-[10px] text-slate-500 leading-normal">Frecuencia de etiquetas recurrentes más compartidas en las marcas analizadas.</p>
                              </div>
                              <div className="h-[260px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                  <BarChart data={
                                    (() => {
                                      const selectedRuns = runs.filter(r => selectedCompareIds.includes(r.id) && r.status === "completed");
                                      const tagCounts: Record<string, number> = {};
                                      selectedRuns.forEach(run => {
                                        run.synthesis?.tags?.forEach(tag => {
                                          const clean = tag.trim();
                                          tagCounts[clean] = (tagCounts[clean] || 0) + 1;
                                        });
                                      });
                                      return Object.keys(tagCounts).map(tag => ({
                                        name: tag,
                                        "Frecuencia (Co-ocurrencia)": tagCounts[tag],
                                      })).sort((a, b) => b["Frecuencia (Co-ocurrencia)"] - a["Frecuencia (Co-ocurrencia)"]).slice(0, 10);
                                    })()
                                  } layout="vertical" margin={{ top: 10, right: 5, left: 10, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                                    <XAxis type="number" stroke="#94A3B8" fontSize={9} tickLine={false} />
                                    <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={9} tickLine={false} width={80} />
                                    <Tooltip 
                                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '11px' }}
                                    />
                                    <Bar dataKey="Frecuencia (Co-ocurrencia)" fill="#6366F1" radius={[0, 4, 4, 0]} barSize={12} />
                                  </BarChart>
                                </ResponsiveContainer>
                              </div>
                            </div>
                          </div>

                          {/* Dynamic insights section */}
                          <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-3">
                            <h4 className="text-[10px] font-bold text-indigo-900 uppercase tracking-wider flex items-center gap-1.5">
                              <Brain size={12} className="text-indigo-600" />
                              Análisis Comparativo Estratégico (AI Synthesis)
                            </h4>
                            <div className="space-y-2 text-xs text-slate-700 leading-relaxed font-medium">
                              <p>
                                De los <strong>{selectedCompareIds.length}</strong> ejes de mercado analizados simultáneamente, se detecta que las conversaciones digitales orbitan fuertemente en torno a etiquetas cruzadas como:{" "}
                                <span className="text-indigo-900 font-bold">
                                  {(() => {
                                    const selectedRuns = runs.filter(r => selectedCompareIds.includes(r.id) && r.status === "completed");
                                    const tagCounts: Record<string, number> = {};
                                    selectedRuns.forEach(run => {
                                      run.synthesis?.tags?.forEach(tag => {
                                        const clean = tag.trim();
                                        tagCounts[clean] = (tagCounts[clean] || 0) + 1;
                                      });
                                    });
                                    return Object.keys(tagCounts).sort((a, b) => tagCounts[b] - tagCounts[a]).slice(0, 3).map(t => `#${t}`).join(", ") || "#SinEtiquetas";
                                  })()}
                                </span>.
                              </p>
                              <p>
                                El sentimiento positivo consolidado destaca principalmente en las marcas que priorizan iniciativas de sostenibilidad e innovación continua, mientras que los picos negativos se concentran en reclamos logísticos y atención de posventa. Se aconseja utilizar el reporte ejecutivo consolidado de forma individualizada para planificar la mitigación de crisis en comités directivos.
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Tab: Status Config */}
            {activeTab === "status" && (
              <motion.div 
                key="status"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-xl mx-auto"
              >
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Estado de Claves de API</h3>
                    <p className="text-xs text-slate-500">Mapeo del estado de configuración en su entorno. En ausencia de claves, se utilizará el fallback inteligente.</p>
                  </div>

                  <hr className="border-slate-100" />

                  <div className="space-y-2.5">
                    {[
                      { name: "Google Custom Search Engine", desc: "Consultas de búsqueda tradicional.", active: integrations.googleCse },
                      { name: "Apify Scraping Network", desc: "Rastreadores directos de redes sociales.", active: integrations.apify },
                      { name: "Groq Synthesis Cloud", desc: "Llama 3 en servidores de baja latencia.", active: integrations.groq },
                      { name: "Soberanía de Datos (Ollama)", desc: "Modelado local y privado.", active: integrations.ollama },
                      { name: "Persistencia MongoDB Atlas", desc: "Respaldos cronológicos corporativos.", active: integrations.mongodb },
                      { name: "Gemini Core Engine", desc: "Fallback principal por defecto para grounding y resúmenes ejecutivos.", active: integrations.gemini }
                    ].map((integ) => (
                      <div key={integ.name} className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between">
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-900">{integ.name}</p>
                          <p className="text-[10px] text-slate-400 font-semibold">{integ.desc}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className={`h-1.5 w-1.5 rounded-full ${integ.active ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`}></span>
                          <span className="text-[9px] font-bold text-slate-500 font-mono">
                            {integ.active ? "ACTIVO" : "STANDBY (FALLBACK)"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </main>

    </div>
  );
}
