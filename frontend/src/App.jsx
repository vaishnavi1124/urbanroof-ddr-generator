import { useState, useRef, useCallback } from "react";

const API = "http://localhost:8000";

// ─── Cyberpunk / Dark Mode Severity Styles ─────────────────────────────────
const SEV_STYLE = {
  Critical: { bg: "rgba(239, 68, 68, 0.15)", border: "#EF4444", text: "#FCA5A5", shadow: "0 0 15px rgba(239, 68, 68, 0.4)" },
  High:     { bg: "rgba(249, 115, 22, 0.15)", border: "#F97316", text: "#FDBA74", shadow: "0 0 15px rgba(249, 115, 22, 0.4)" },
  Moderate: { bg: "rgba(245, 158, 11, 0.15)", border: "#F59E0B", text: "#FCD34D", shadow: "0 0 15px rgba(245, 158, 11, 0.4)" },
  Low:      { bg: "rgba(16, 185, 129, 0.15)", border: "#10B981", text: "#6EE7B7", shadow: "0 0 15px rgba(16, 185, 129, 0.4)" },
};

function Badge({ sev }) {
  const s = SEV_STYLE[sev] || SEV_STYLE.Low;
  return (
    <span className="cyber-badge" style={{
      background: s.bg, border: `1px solid ${s.border}`, color: s.text, boxShadow: s.shadow,
      padding: "4px 12px", borderRadius: 4, fontSize: 11, fontWeight: 800,
      textTransform: "uppercase", letterSpacing: "0.1em", whiteSpace: "nowrap",
      display: "inline-flex", alignItems: "center", gap: 8, backdropFilter: "blur(4px)"
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: s.text, boxShadow: `0 0 8px ${s.text}` }} />
      {sev}
    </span>
  );
}

// ─── Holographic Glass Card ────────────────────────────────────────────────
function Card({ title, icon, children, accent = "#6366F1", delay = "0s" }) {
  return (
    <div className="holo-card animate-slide-up" style={{ animationDelay: delay, '--accent': accent }}>
      <div className="holo-card-header" style={{ borderLeft: `3px solid ${accent}` }}>
        <div className="icon-wrapper" style={{ background: `linear-gradient(135deg, ${accent}22, transparent)`, color: accent, border: `1px solid ${accent}44` }}>
          {icon}
        </div>
        <h3 className="card-title">{title}</h3>
      </div>
      <div className="holo-card-body">{children}</div>
    </div>
  );
}

// ─── Image Display (Web Dashboard) ─────────────────────────────────────────
function ReportImage({ url, caption }) {
  const [err, setErr] = useState(false);
  const [ok, setOk]   = useState(false);
  
  if (!url || err) return (
    <div className="missing-image-box">
      <span className="pulse-dot"></span> Image Not Available / Failed to Load
    </div>
  );
  
  return (
    <div className="image-container">
      {!ok && <div className="cyber-skeleton" style={{ height: 180 }}></div>}
      <img src={`${API}${url}`} alt={caption} onLoad={() => setOk(true)} onError={() => setErr(true)}
        style={{ width: "100%", display: ok ? "block" : "none", maxHeight: 300, objectFit: "cover" }} />
      {caption && ok && (
        <div className="image-caption">
          {caption}
        </div>
      )}
    </div>
  );
}

// ─── Image Display (Print UI) ─────────────────────────────────────────────
function PrintImage({ url, caption }) {
  if (!url) return null;
  return (
    <div className="print-img-wrapper">
      <img src={`${API}${url}`} alt={caption} />
      {caption && <div className="print-img-caption">{caption}</div>}
    </div>
  );
}

// ─── AI Drop Zone ──────────────────────────────────────────────────────────
function DropZone({ label, icon, file, onFile, hint }) {
  const [drag, setDrag] = useState(false);
  const ref = useRef();
  const onDrop = useCallback(e => {
    e.preventDefault(); setDrag(false);
    const f = e.dataTransfer.files[0];
    if (f?.type === "application/pdf") onFile(f);
  }, [onFile]);

  const isActive = drag || file;
  
  return (
    <div 
      className={`ai-drop-zone ${drag ? 'drag-active' : ''} ${file ? 'has-file' : ''}`}
      onDragOver={e => { e.preventDefault(); setDrag(true); }} 
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop} 
      onClick={() => ref.current.click()}
    >
      <div className="scanner-line"></div>
      <input ref={ref} type="file" accept=".pdf" style={{ display: "none" }} onChange={e => e.target.files[0] && onFile(e.target.files[0])} />
      
      <div className="drop-icon" style={{ textShadow: isActive ? "0 0 20px rgba(99, 102, 241, 0.8)" : "none" }}>
        {file ? "✅" : icon}
      </div>
      <div className="drop-label">{label}</div>
      {file
        ? <div className="file-success">{file.name}</div>
        : <div className="file-hint">{hint}</div>}
    </div>
  );
}

// ─── Terminal Progress Tracker ─────────────────────────────────────────────
const STEPS = [
  "INITIALIZING NEURAL NET...", "EXTRACTING RAW TELEMETRY...", "ANALYZING THERMAL SIGNATURES...", 
  "CROSS-REFERENCING DATASETS...", "RUNNING GPT-4O DIAGNOSTICS...", "SYNTHESIZING VECTORS...", "FINALIZING REPORT..."
];

function ProgressTracker({ step }) {
  const progress = Math.min(100, Math.round((step / STEPS.length) * 100));
  
  return (
    <div className="terminal-tracker animate-slide-up">
      <div className="terminal-header">
        <span className="dot red"></span><span className="dot yellow"></span><span className="dot green"></span>
        <span className="terminal-title">SYSTEM STATUS</span>
      </div>
      <div className="terminal-body">
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
          <span className="terminal-text glitch" data-text={STEPS[Math.min(step, STEPS.length - 1)]}>
            {STEPS[Math.min(step, STEPS.length - 1)]}
          </span>
          <span className="terminal-percent">{progress}%</span>
        </div>
        <div className="cyber-progress-bg">
          <div className="cyber-progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}

// ─── Main DDR Viewer ───────────────────────────────────────────────────────
function DDRViewer({ ddr, imageMap, stats, sessionId }) {
  if (!ddr) {
    return (
      <div className="ai-error-card">
        <div className="error-icon">⚠️</div>
        <h3>SYSTEM HALT: GENERATION INCOMPLETE</h3>
        <p>The neural net terminated the sequence before completion. Context window exceeded. Please reset and retry.</p>
      </div>
    );
  }

  const [tab, setTab] = useState("summary");

  const TABS = [
    { id: "summary",   label: "OVERVIEW",     icon: "⎔" },
    { id: "areas",     label: "DIAGNOSTICS",  icon: "⌖" },
    { id: "thermal",   label: "THERMALS",     icon: "♨" },
    { id: "actions",   label: "PROTOCOLS",    icon: "⚡" },
    { id: "checklist", label: "AUDIT LOG",    icon: "✓" },
  ];

  const inspImg  = (pg) => imageMap?.inspection_pages?.[`page_${pg}`];
  const thermImg = (pg) => imageMap?.thermal_pages?.[`page_${pg}`];
  const pd = ddr.propertyDetails || {};

  // Components for the formal print layout headers/footers
  const PrintHeader = () => (
    <div className="print-header">
      <div>
        <div className="print-header-title">UrbanRoof</div>
        <div>IR-, Detailed Diagnosis Report of</div>
        <div>{pd.flatNumber ? `Flat ${pd.flatNumber}, ${pd.propertyType || ''}` : "Property"}</div>
      </div>
    </div>
  );

  const PrintFooter = () => (
    <div className="print-footer">
      <div>www.urbaroof.in.</div>
      <div style={{ textAlign: "center" }}>Urban Roof Private Limited</div>
      <div className="page-number"></div>
    </div>
  );

  return (
    <div className="viewer-container">
      {/* ========================================================================= */}
      {/* ======================= WEB UI (CYBERPUNK DASHBOARD) ==================== */}
      {/* ========================================================================= */}
      <div className="print-hidden">
        {/* HUD Header */}
        <div className="hud-header avoid-break">
          <div className="hud-scan-line"></div>
          <div className="hud-content">
            <div>
              <div className="hud-eyebrow">URBANROOF // AI DIAGNOSTIC ENGINE V2.0</div>
              <h1 className="hud-title">DIAGNOSTIC REPORT</h1>
              <div className="hud-subtitle">
                <span className="cyber-tag">ID: {pd.flatNumber || "UNKNOWN"}</span>
                <span className="cyber-tag">TS: {pd.inspectionDate || "00.00.00"}</span>
                <span className="cyber-tag">OP: {pd.inspectedBy || "AI_AGENT"}</span>
              </div>
            </div>
            
            <div className="hud-metrics">
              <Badge sev={ddr.severityAssessment?.overall || "Moderate"} />
              {pd.overallScore && (
                <div className="cyber-score">
                  <div className="score-val">{pd.overallScore}</div>
                  <div className="score-lbl">INTEGRITY</div>
                </div>
              )}
            </div>
          </div>
          
          <div className="hud-stats-grid">
            {[
              ["ASSET TYPE", pd.propertyType], ["LEVELS", pd.floors], ["PRIOR AUDIT", pd.previousAudit],
              ["VISUAL VECTORS", stats?.inspection_pages], ["THERMAL VECTORS", stats?.thermal_pages],
            ].filter(([_, v]) => v).map(([k, v], i) => (
              <div key={i} className="hud-stat-box">
                <div className="hud-stat-lbl">{k}</div>
                <div className="hud-stat-val">{v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Executive Summary */}
        {ddr.executiveSummary && (
          <div className="cyber-summary avoid-break animate-slide-up">
            <div className="summary-glitch"></div>
            <div className="summary-title">▶ EXECUTIVE_SUMMARY.txt</div>
            <p>{ddr.executiveSummary}</p>
          </div>
        )}

        {/* Cyber Tabs */}
        <div className="cyber-tabs no-print">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`cyber-tab ${tab === t.id ? 'active' : ''}`}>
              <span className="tab-icon">{t.icon}</span> {t.label}
            </button>
          ))}
        </div>

        {/* ── Tab Content ── */}
        <div className="tab-content">
          
          {/* ── Tab 1: Summary ── */}
          <div className={tab === "summary" ? "" : "web-tab-hidden"}>
            {ddr.issueSummary?.length > 0 && (
              <div className="avoid-break">
                <Card title="DETECTED ANOMALIES" icon="⚠" accent="#EF4444" delay="0.1s">
                  <div className="cyber-table-wrapper">
                    <table className="cyber-table">
                      <thead>
                        <tr><th>#</th><th>IMPACT VECTOR</th><th>ROOT SOURCE</th><th>SEVERITY</th></tr>
                      </thead>
                      <tbody>
                        {ddr.issueSummary.map((item, i) => (
                          <tr key={i}>
                            <td className="text-cyan">{item.id || i + 1}</td>
                            <td className="text-white">{item.impactedArea}</td>
                            <td className="text-slate">{item.exposedArea}</td>
                            <td><Badge sev={item.severity} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            )}

            <div className="cyber-grid-2">
              {ddr.probableRootCauses?.length > 0 && (
                <div className="avoid-break">
                  <Card title="CAUSALITY ANALYSIS" icon="⎈" accent="#8B5CF6" delay="0.2s">
                    <div className="causality-list">
                      {ddr.probableRootCauses.map((rc, i) => (
                        <div key={i} className="causality-item">
                          <div className="cau-num">0{i + 1}</div>
                          <div className="cau-data">
                            <h4 className="text-white">{rc.cause}</h4>
                            <p className="text-slate">{rc.explanation}</p>
                            <div className="cau-tags">
                              {rc.affectedAreas?.map((a, j) => <span key={j}>{a}</span>)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              <div className="cyber-flex-col">
                {ddr.additionalNotes?.length > 0 && (
                  <div className="avoid-break">
                    <Card title="AGENT LOGS" icon="▤" accent="#0EA5E9" delay="0.3s">
                      <ul className="cyber-list">
                        {ddr.additionalNotes.map((n, i) => <li key={i}>{n}</li>)}
                      </ul>
                    </Card>
                  </div>
                )}
                {ddr.missingOrUnclearInfo?.length > 0 && (
                  <div className="avoid-break">
                    <Card title="DATA CORRUPTION / MISSING" icon="⍰" accent="#F59E0B" delay="0.4s">
                      <div className="corruption-list">
                        {ddr.missingOrUnclearInfo.map((m, i) => (
                          <div key={i} className="corruption-item"><span>[ERR]</span> {m}</div>
                        ))}
                      </div>
                    </Card>
                  </div>
                )}
              </div>
            </div>
            
            <div className="print-hidden">
              <Card title="RAW VISUAL INGESTION" icon="◩" accent="#64748B" delay="0.5s">
                <div className="cyber-image-grid">
                  {Object.entries(imageMap?.inspection_pages || {}).slice(0, 10).map(([k, url]) => (
                    <ReportImage key={k} url={url} caption={k.replace("page_", "SECTOR ")} />
                  ))}
                </div>
              </Card>
            </div>
          </div>

          {/* ── Tab 2: Areas ── */}
          <div className={tab === "areas" ? "" : "web-tab-hidden"}>
            {ddr.areaWiseObservations?.map((area, i) => (
              <div key={i} className="avoid-break">
                <Card title={`ZONE: ${area.area}`} icon="⌖" accent={SEV_STYLE[area.severity]?.border || "#06B6D4"} delay={`${i * 0.1}s`}>
                  <div className="cyber-grid-2">
                    <div className="zone-data">
                      <div className="flex-between mb-4">
                        <span className="cyber-label">TELEMETRY DATA</span>
                        <Badge sev={area.severity} />
                      </div>

                      {area.negativeObservations?.length > 0 && (
                        <div className="data-box impact-box">
                          <h5>▼ IMPACT VECTOR (NEGATIVE)</h5>
                          <ul className="cyber-list">{area.negativeObservations.map((o, j) => <li key={j}>{o}</li>)}</ul>
                        </div>
                      )}

                      {area.positiveObservations?.length > 0 && (
                        <div className="data-box source-box">
                          <h5>▲ SOURCE VECTOR (POSITIVE)</h5>
                          <ul className="cyber-list">{area.positiveObservations.map((o, j) => <li key={j}>{o}</li>)}</ul>
                        </div>
                      )}

                      {area.thermalData && (
                        <div className="data-box thermal-box">
                          <h5>♨ THERMAL READINGS</h5>
                          <div className="therm-stats">
                            {area.thermalData.hotspot && <div><span className="t-dot hot"></span> HIGH: {area.thermalData.hotspot}</div>}
                            {area.thermalData.coldspot && <div><span className="t-dot cold"></span> LOW: {area.thermalData.coldspot}</div>}
                            {area.thermalData.emissivity && <div><span className="t-dot grey"></span> EMIS: {area.thermalData.emissivity}</div>}
                          </div>
                          {area.thermalData.interpretation && <p className="t-interp">{area.thermalData.interpretation}</p>}
                        </div>
                      )}
                    </div>

                    <div className="zone-visuals">
                      <span className="cyber-label mb-4 block">VISUAL EVIDENCE</span>
                      <div className="image-stack">
                        {(area.thermalPageNums || []).slice(0, 2).map((pg, j) => <ReportImage key={j} url={thermImg(pg)} caption={`THERMAL_SCAN_${pg}`} />)}
                        {(!area.thermalPageNums?.length) && <ReportImage url={thermImg(i + 1)} caption={`THERMAL_SCAN_${i + 1}`} />}
                        {(area.inspectionPhotoPages || []).slice(0, 1).map((pg, j) => <ReportImage key={j} url={inspImg(pg)} caption={`VISUAL_INSP_${pg}`} />)}
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            ))}
          </div>

          {/* ── Tab 3: Thermal Dump ── */}
          <div className={tab === "thermal" ? "" : "web-tab-hidden"}>
            <Card title="FULL THERMAL SPECTRUM" icon="♨" accent="#EF4444">
              <p className="text-slate mb-4">RAW INFRARED DATA INGESTION COMPLETE. BOSCH GTC 400C CALIBRATED.</p>
              <div className="cyber-image-grid">
                {Object.entries(imageMap?.thermal_pages || {})
                  .sort(([a], [b]) => parseInt(a.replace("page_", "")) - parseInt(b.replace("page_", "")))
                  .map(([k, url]) => <ReportImage key={k} url={url} caption={`T_SCAN_${k.replace("page_", "")}`} />)}
              </div>
            </Card>
          </div>

          {/* ── Tab 4: Actions ── */}
          <div className={tab === "actions" ? "" : "web-tab-hidden"}>
            {ddr.severityAssessment && (
              <div className="avoid-break">
                <Card title="THREAT ASSESSMENT" icon="⚠" accent="#F59E0B">
                  <div className="threat-header">
                    <span className="cyber-label">SYSTEM-WIDE THREAT LEVEL:</span>
                    <Badge sev={ddr.severityAssessment.overall} />
                  </div>
                  {ddr.severityAssessment.reasoning && <p className="text-slate mb-4">{ddr.severityAssessment.reasoning}</p>}
                  <div className="threat-list">
                    {ddr.severityAssessment.breakdown?.map((b, i) => (
                      <div key={i} className="threat-item">
                        <div>
                          <strong className="text-white">{b.item}</strong>
                          {b.reasoning && <span className="text-slate"> // {b.reasoning}</span>}
                        </div>
                        <Badge sev={b.severity} />
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}

            {ddr.recommendedActions?.length > 0 && (
              <div className="avoid-break">
                <Card title="REMEDIATION PROTOCOLS" icon="⚡" accent="#10B981">
                  {["Immediate", "Short-term", "Long-term"].map(priority => {
                    const items = ddr.recommendedActions.filter(a => a.priority === priority);
                    if (!items.length) return null;
                    const pColor = priority === "Immediate" ? "#EF4444" : priority === "Short-term" ? "#F59E0B" : "#0EA5E9";
                    return (
                      <div key={priority} className="protocol-tier">
                        <div className="tier-header" style={{ color: pColor }}>
                          <span className="glow-bar" style={{ background: pColor }}></span>
                          PROTOCOL: {priority.toUpperCase()}
                        </div>
                        <div className="tier-list">
                          {items.map((a, j) => (
                            <div key={j} className="protocol-item" style={{ borderLeftColor: pColor }}>
                              <h4 className="text-white">{a.action}</h4>
                              {a.area && <span className="cyber-tag" style={{ marginBottom: 8, display: 'inline-block' }}>LOC: {a.area}</span>}
                              {a.details && <p className="text-slate">{a.details}</p>}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </Card>
              </div>
            )}
          </div>

          {/* ── Tab 5: Checklist ── */}
          <div className={tab === "checklist" ? "" : "web-tab-hidden"}>
            {ddr.checklistFindings && [
              { title: "HYDRAULIC AUDIT", icon: "⑄", data: ddr.checklistFindings.wcChecklist, accent: "#0EA5E9" },
              { title: "STRUCTURAL AUDIT", icon: "◫", data: ddr.checklistFindings.externalWallChecklist, accent: "#8B5CF6" }
            ].map(({ title, icon, accent, data }) => data && (
              <div key={title} className="avoid-break">
                <Card title={title} icon={icon} accent={accent} delay="0.1s">
                  <div className="cyber-grid-2">
                    {Object.entries(data).map(([k, v]) => {
                      const isFlagged = ["Yes","yes","All time","Moderate"].includes(v);
                      return (
                        <div key={k} className={`audit-item ${isFlagged ? 'warn' : 'safe'}`}>
                          <div className="audit-lbl">{k.replace(/([A-Z])/g, ' $1').trim()}</div>
                          <div className="audit-val">{isFlagged ? "⚠ DETECTED" : "✓ CLEAR"}: {v || "N/A"}</div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* ========================================================================= */}

      {/* ========================================================================= */}
      {/* ================== PRINT UI (FORMAL A4 PDF EXPORT) ====================== */}
      {/* ========================================================================= */}
      {/* This section matches "Main DDR.pdf" exactly. Hidden on screen, shown on print. */}
      <div className="screen-only-hide formal-print-ui">
        
        {/* PAGE 1: COVER PAGE */}
        <div className="a4-page">
          <div className="cover-content">
            <div style={{ fontSize: "14px", fontWeight: "bold", marginBottom: "50px" }}>{pd.inspectionDate || new Date().toLocaleDateString()}</div>
            <div style={{ fontSize: "14px", fontWeight: "bold", marginBottom: "100px" }}>Report ID: {sessionId || Math.random().toString(36).substr(2, 8).toUpperCase()}</div>
            
            <h1 style={{ fontSize: "36px", color: "#E46C0A", borderBottom: "3px solid #E46C0A", paddingBottom: "10px", margin: "0 0 10px 0" }}>
              Detailed Diagnosis Re
            </h1>
            <h2 style={{ fontSize: "24px", color: "#000", margin: "0 0 100px 0", fontWeight: "normal" }}>UrbanR</h2>

            <div style={{ marginBottom: "40px" }}>
              <strong style={{ fontSize: "16px" }}>Inspected & Prepared By:</strong><br/>
              <span style={{ fontSize: "14px" }}>{pd.inspectedBy || "UrbanRoof Technical Team"}</span>
            </div>

            <div>
              <strong style={{ fontSize: "16px" }}>Prepared For:</strong><br/>
              <span style={{ fontSize: "14px" }}>{pd.flatNumber ? `Flat No-${pd.flatNumber}` : "Client"},</span><br/>
              <span style={{ fontSize: "14px" }}>{pd.propertyType || "Residential Property"}</span>
            </div>
          </div>
        </div>

        {/* PAGE 2: WELCOME & ABOUT US */}
        <div className="a4-page">
          <PrintHeader />
          <div className="page-content">
            <h2 className="sec-heading">Welcome</h2>
            <p className="doc-text">
              Thank you for choosing UrbanRoof to help you navigate health of your chosen property. We've put together for you an inspection data and its analysis; and also recommended required solutions. Please read this report very carefully as it will provide you with transparency of your property's health.
            </p>

            <h2 className="sec-heading" style={{ marginTop: "40px" }}>About Us</h2>
            <p className="doc-text">
              The Idea, UrbanRoof was born in 2016 when founder noticed that there were no easy, transparent, and straightforward process for the diagnosis & treatment of the building & constructions. Also, the important aspect, Diagnosis was simply missing or there was no alternative that can lead to ultimate solution to eliminate the impact of persistent issues. Most of the solutions were forcefully convinced than conveyed due to the lack of awareness at client's end. Since its incorporation, the company has become the leading provider in Pune & Mumbai for waterproofing, repair & rehabilitation of building & constructions.
            </p>
            <p className="doc-text">
              Being one of the leaders of the building repair and rehabilitation Industry, at UrbanRoof we believe that there is a better way to handle repair, rehabilitation, and restoration of your precious property. We are obsessed to prevent solve the smallest to the biggest issues of the constructed properties.
            </p>
            <p className="doc-text">
              Our team of SMEs (subject matter experts) educates you about the actual situation and all optimum solutions. We do detail inspection, and generate detailed diagnosis report, and consult you with the itemized list of all probable solutions along with their impact across the period for better understanding and transparency.
            </p>
            <p className="doc-text">
              99% decision failures are due to decisions take with no knowledge/ limited knowledge/ forced decision making. Hence, we believe in giving the decision making power to the patron by educating and simplifying all constructions related information. This also helps our client to achieve the economic and effective solution.
            </p>
            <div style={{ marginTop: "40px", fontSize: "12px", fontWeight: "bold" }}>
              e-Mail: info@urbanroof.in | Phone: +91-8925-805-805<br/>
              Office No. 03, Akshay house, Anand Nagar, Sinhgad Road, Pune-411051
            </div>
          </div>
          <PrintFooter />
        </div>

        {/* PAGE 3: DATA & INFO DISCLAIMER */}
        <div className="a4-page">
          <PrintHeader />
          <div className="page-content">
            <h2 className="sec-heading">Data and Information Disclaimer</h2>
            <p className="doc-text">This property inspection is not an exhaustive inspection of the structure, systems, or components the inspection may not reveal all deficiencies. A health checkup helps to reduce some of the risk involved in the property/structure & premises, but it cannot eliminate these risks, nor can the inspection anticipate future events or changes in performance due to changes in use or occupancy.</p>
            <p className="doc-text">It is recommended that you obtain as much information as is available about this property/ structure, including any owners disclosures, previous inspection reports, engineering reports, building/ remodeling permits, and reports performed for or by relocation companies, municipal inspection departments, lenders, insurers, and appraisers You should also attempt to determine whether repairs, renovation, remodeling, additions, or other such activities have taken place at this property It is not the inspector's responsibility to confirm that information obtained from these sources is complete or accurate or that this inspection is consistent with the opinions expressed in previous or future reports.</p>
            <p className="doc-text">An inspection addresses only those components and conditions that are present, visible, and accessible at the time of the inspection. While there may be other parts, components, or systems present, only those items specifically noted as being inspected were inspected. The inspector is not required to move furnishings or stored items. The inspection report may address issues that are code based or may refer to a particular code however, this is NOT a code compliance inspection and does NOT verify compliance with manufacturer's installation instructions. The inspection does NOT imply insurability or warrantability of the structure or its components, although some safety issues may be addressed in this report.</p>
            <p className="doc-text">The inspection of this property is subject to limitations and conditions set out in this Report.</p>
          </div>
          <PrintFooter />
        </div>

        {/* PAGE 4: INTRODUCTION & GENERAL INFO */}
        <div className="a4-page">
          <PrintHeader />
          <div className="page-content">
            <h2 className="sec-heading">SECTION 1: INTRODUCTION</h2>
            <h3 className="sub-heading">1.1 OBJECTIVE OF THE HEALTH ASSESSMENT</h3>
            <ul className="doc-list">
              <li>To facilitate detection of all possible flaws, problems & occurrences that might exist & analyze cause effects of it.</li>
              <li>To prioritize the immediate repair & protection measures to be taken if any.</li>
              <li>To evaluate possibly accurate scope of work further to design estimate & cost analysis for execution/treatment.</li>
            </ul>

            <h3 className="sub-heading" style={{ marginTop: "20px" }}>1.2 SCOPE OF WORK</h3>
            <p className="doc-text">
              Conducting visual site inspection using necessary assessment tools like Tapping Hammer, Crack gauge, IR Thermography, Moisture & pH meter to be carried out by Urban Roof technical team.
            </p>

            <h2 className="sec-heading" style={{ marginTop: "30px" }}>SECTION 2: GENERAL INFORMATION</h2>
            <table className="ur-table">
              <tbody>
                <tr><td width="30%"><strong>Customer/Site:</strong></td><td>{pd.flatNumber || "N/A"}</td></tr>
                <tr><td><strong>Type of structure:</strong></td><td>{pd.propertyType || "N/A"}</td></tr>
                <tr><td><strong>Floors:</strong></td><td>{pd.floors || "N/A"}</td></tr>
                <tr><td><strong>Date of Inspection:</strong></td><td>{pd.inspectionDate || "N/A"}</td></tr>
                <tr><td><strong>Inspected By:</strong></td><td>{pd.inspectedBy || "N/A"}</td></tr>
                <tr><td><strong>Previous Audit Done:</strong></td><td>{pd.previousAudit || "No"}</td></tr>
                <tr><td><strong>Previous Repairs:</strong></td><td>{pd.previousRepair || "No"}</td></tr>
              </tbody>
            </table>
          </div>
          <PrintFooter />
        </div>

        {/* PAGE 5: SUMMARY OF FINDINGS */}
        <div className="a4-page">
          <PrintHeader />
          <div className="page-content">
            <h2 className="sec-heading">SECTION 3: SUMMARY OF FINDINGS</h2>
            {ddr.executiveSummary && (
              <p className="doc-text" style={{ marginBottom: "20px" }}>{ddr.executiveSummary}</p>
            )}

            <h3 className="sub-heading">3.1 SUMMARY TABLE</h3>
            <table className="ur-table-green">
              <thead>
                <tr>
                  <th width="10%">Point No</th>
                  <th width="40%">Impacted Area (-ve side)</th>
                  <th width="40%">Exposed Area (+ve side)</th>
                  <th width="10%">Severity</th>
                </tr>
              </thead>
              <tbody>
                {ddr.issueSummary?.map((item, i) => (
                  <tr key={i}>
                    <td style={{ textAlign: "center", fontWeight: "bold" }}>{item.id || i + 1}</td>
                    <td>{item.impactedArea}</td>
                    <td>{item.exposedArea}</td>
                    <td style={{ textAlign: "center", fontWeight: "bold" }}>{item.severity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PrintFooter />
        </div>

        {/* PAGES 6+: DETAILED OBSERVATIONS & VISUAL EVIDENCE */}
        {ddr.areaWiseObservations?.map((area, i) => {
          const therm = area.thermalPageNums?.[0] || (i+1);
          const insp = area.inspectionPhotoPages?.[0];
          
          return (
            <div className="a4-page" key={`area-${i}`}>
              <PrintHeader />
              <div className="page-content">
                {i === 0 && <h2 className="sec-heading">SECTION 4: VISUAL OBSERVATION AND READINGS</h2>}
                
                <h3 className="sub-heading" style={{ color: "#E46C0A", borderBottom: "1px solid #ccc", paddingBottom: "5px" }}>
                  4.{i+1} LOCATION: {area.area.toUpperCase()}
                </h3>
                
                <div style={{ display: "flex", gap: "20px", marginTop: "15px" }}>
                  {/* Left Column: Text Data */}
                  <div style={{ flex: 1 }}>
                    {area.negativeObservations?.length > 0 && (
                      <div style={{ marginBottom: "15px" }}>
                        <strong style={{ fontSize: "12px" }}>Negative Side (Impacted):</strong>
                        <ul className="doc-list" style={{ marginTop: "5px" }}>
                          {area.negativeObservations.map((o, j) => <li key={j}>{o}</li>)}
                        </ul>
                      </div>
                    )}

                    {area.positiveObservations?.length > 0 && (
                      <div style={{ marginBottom: "15px" }}>
                        <strong style={{ fontSize: "12px" }}>Positive Side (Source):</strong>
                        <ul className="doc-list" style={{ marginTop: "5px" }}>
                          {area.positiveObservations.map((o, j) => <li key={j}>{o}</li>)}
                        </ul>
                      </div>
                    )}

                    {area.thermalData && (
                      <div style={{ background: "#f2f2f2", padding: "10px", border: "1px solid #ccc", fontSize: "11px" }}>
                        <strong>Thermal Readings:</strong> Hot: {area.thermalData.hotspot || "N/A"} | Cold: {area.thermalData.coldspot || "N/A"} | Emissivity: {area.thermalData.emissivity || "N/A"}<br/>
                        <em style={{ display: "block", marginTop: "5px" }}>{area.thermalData.interpretation}</em>
                      </div>
                    )}
                  </div>
                  
                  {/* Right Column: Contextual Images */}
                  <div style={{ flex: 1 }}>
                     <PrintImage url={thermImg(therm)} caption={`Thermal Scan - ${area.area}`} />
                     {insp && <PrintImage url={inspImg(insp)} caption={`Visual Inspection - ${area.area}`} />}
                  </div>
                </div>
              </div>
              <PrintFooter />
            </div>
          );
        })}

        {/* PAGE X: ANALYSIS & SUGGESTIONS */}
        <div className="a4-page">
          <PrintHeader />
          <div className="page-content">
            <h2 className="sec-heading">SECTION 5: ANALYSIS & SUGGESTIONS</h2>
            
            {ddr.severityAssessment && (
              <div style={{ marginBottom: "20px" }}>
                <h3 className="sub-heading">5.1 SEVERITY ASSESSMENT</h3>
                <p className="doc-text"><strong>Overall Property Severity: {ddr.severityAssessment.overall}</strong></p>
                {ddr.severityAssessment.reasoning && (
                  <p className="doc-text" style={{ marginTop: "5px" }}>{ddr.severityAssessment.reasoning}</p>
                )}
              </div>
            )}

            {ddr.probableRootCauses?.length > 0 && (
              <div style={{ marginBottom: "20px" }}>
                <h3 className="sub-heading">5.2 PROBABLE ROOT CAUSES</h3>
                {ddr.probableRootCauses.map((rc, i) => (
                  <div key={i} style={{ marginBottom: "10px" }}>
                    <strong style={{ fontSize: "12px" }}>{i+1}. {rc.cause}</strong>
                    <p className="doc-text" style={{ margin: "2px 0 0 0" }}>{rc.explanation}</p>
                  </div>
                ))}
              </div>
            )}

            {ddr.recommendedActions?.length > 0 && (
              <div style={{ marginBottom: "20px" }}>
                <h3 className="sub-heading">5.3 ACTIONS REQUIRED & SUGGESTED THERAPIES</h3>
                {["Immediate", "Short-term", "Long-term"].map(priority => {
                  const items = ddr.recommendedActions.filter(a => a.priority === priority);
                  if (!items.length) return null;
                  return (
                    <div key={priority} style={{ marginBottom: "10px" }}>
                      <strong style={{ fontSize: "12px", textDecoration: "underline" }}>{priority} Actions:</strong>
                      <ul className="doc-list" style={{ marginTop: "5px" }}>
                        {items.map((a, j) => (
                          <li key={j}>
                            <strong>{a.action}</strong> {a.area ? `(${a.area})` : ""}: {a.details}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
            
            {ddr.additionalNotes?.length > 0 && (
              <div style={{ marginBottom: "20px" }}>
                <h3 className="sub-heading">5.4 ADDITIONAL NOTES</h3>
                <ul className="doc-list">
                  {ddr.additionalNotes.map((note, i) => <li key={i}>{note}</li>)}
                </ul>
              </div>
            )}

            {ddr.missingOrUnclearInfo?.length > 0 && (
              <div style={{ marginBottom: "20px" }}>
                <h3 className="sub-heading">5.5 MISSING OR UNCLEAR INFORMATION</h3>
                <ul className="doc-list" style={{ color: "#E46C0A" }}>
                  {ddr.missingOrUnclearInfo.map((info, i) => <li key={i}>⚠ {info}</li>)}
                </ul>
              </div>
            )}
          </div>
          <PrintFooter />
        </div>

        {/* PAGE Y: CHECKLIST FINDINGS */}
        {ddr.checklistFindings && (
          <div className="a4-page">
            <PrintHeader />
            <div className="page-content">
              <h2 className="sec-heading">SECTION 6: CHECKLIST FINDINGS</h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                {[
                  { title: "WC & Plumbing Audit", data: ddr.checklistFindings.wcChecklist },
                  { title: "Exterior Structural Audit", data: ddr.checklistFindings.externalWallChecklist }
                ].map(({ title, data }) => data && (
                  <div key={title}>
                    <h3 className="sub-heading">{title}</h3>
                    <table className="ur-table">
                      <tbody>
                        {Object.entries(data).map(([k, v]) => (
                          <tr key={k}>
                            <td width="70%">{k.replace(/([A-Z])/g, ' $1').trim()}</td>
                            <td style={{ fontWeight: "bold", color: ["Yes","yes","All time","Moderate"].includes(v) ? "#DC2626" : "#16A34A" }}>
                              {v || "Not Available"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </div>
            <PrintFooter />
          </div>
        )}

        {/* PAGE Z: DISCLAIMERS */}
        <div className="a4-page">
          <PrintHeader />
          <div className="page-content">
            <h2 className="sec-heading">SECTION 7: LIMITATION AND PRECAUTION NOTE</h2>
            <p className="doc-text">
              Information provided in this report is a general overview of the most obvious repairs that may be needed. It is not intended to be an exhaustive list. The ultimate decision of what to repair or replace is clients. One client /owner may decide that certain conditions require repair or replacement, while another will not.
            </p>
            <p className="doc-text">
              The inspection is not technically exhaustive (due to reasons such as budget constraints), the property inspection provides the client with a basic overview of the condition of the unit. Further, there are many complex systems in the property that are common element and not within the scope of the inspection.
            </p>
            <p className="doc-text">
              Some conditions noted, such as structural cracks & other signs of settlement indicate a potential problem that the structure of the building, or at least part of it, is overstressed. A structure when stretched beyond its capacity, may collapse without further warning signs. When such cracks suddenly develop, or appear to widen and/or spread, the findings must be reported immediately to the Structural Engineer, Buildings Department.
            </p>
            <h2 className="sec-heading" style={{ marginTop: "30px" }}>Legal Disclaimer</h2>
            <p className="doc-text">
              UrbanRoof (Hereinafter "INSPECTOR") has performed a visual & non-destructive test inspection of the property/structure and provides the CLIENT with an inspection report giving an opinion of the present condition of the property, based on a visual & non-destructive examination of the readily accessible features & elements of the property.
            </p>
            <p className="doc-text">
              This report is subject to copy rights held with UrbanRoof Private Limited. No part of this report service may be given, lent, resold, or disclosed to noncustomers, and used as evidence in the court of the law without written approval of UrbanRoof Private Limited, Pune.
            </p>
          </div>
          <PrintFooter />
        </div>

      </div>
      {/* ========================================================================= */}
    </div>
  );
}

// ─── Main App Shell ────────────────────────────────────────────────────────
export default function App() {
  const [inspFile,  setInspFile]  = useState(null);
  const [thermFile, setThermFile] = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [step,      setStep]      = useState(0);
  const [result,    setResult]    = useState(null);
  const [error,     setError]     = useState(null);

  const canGenerate = inspFile && thermFile && !loading;

  const generate = async () => {
    if (!canGenerate) return;
    setLoading(true); setError(null); setResult(null); setStep(1);

    const form = new FormData();
    form.append("inspection_report", inspFile);
    form.append("thermal_report",    thermFile);

    let s = 1;
    const timer = setInterval(() => { if (s < STEPS.length - 1) { s++; setStep(s); } }, 8000);

    try {
      const res = await fetch(`${API}/api/generate-ddr`, { method: "POST", body: form });
      clearInterval(timer); setStep(STEPS.length);
      if (!res.ok) throw new Error((await res.json()).detail || `HTTP ${res.status}`);
      setResult(await res.json());
    } catch (e) {
      clearInterval(timer); setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;500;600;700&family=Share+Tech+Mono&display=swap');
        
        /* THEME GLOBALS */
        :root {
          --bg-dark: #05050A; --bg-panel: #0A0D1A; --bg-card: rgba(13, 17, 33, 0.7);
          --neon-cyan: #06B6D4; --neon-indigo: #6366F1; --neon-pink: #EC4899;
          --text-main: #F8FAFC; --text-muted: #94A3B8; --border-dim: rgba(255,255,255,0.08);
          --font-main: 'Rajdhani', sans-serif; --font-mono: 'Share Tech Mono', monospace;
        }

        body { margin: 0; font-family: var(--font-main); background: var(--bg-dark); color: var(--text-main); overflow-x: hidden; }
        * { box-sizing: border-box; }

        /* ANIMATIONS */
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes scan { 0% { top: 0; opacity: 0; } 10% { opacity: 1; } 90% { opacity: 1; } 100% { top: 100%; opacity: 0; } }
        @keyframes pulse-glow { 0%, 100% { opacity: 0.5; filter: drop-shadow(0 0 10px var(--neon-cyan)); } 50% { opacity: 1; filter: drop-shadow(0 0 20px var(--neon-cyan)); } }
        @keyframes glitch { 0% { transform: translate(0) } 20% { transform: translate(-2px, 2px) } 40% { transform: translate(-2px, -2px) } 60% { transform: translate(2px, 2px) } 80% { transform: translate(2px, -2px) } 100% { transform: translate(0) } }

        .animate-slide-up { animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; }
        .text-white { color: #FFFFFF; } .text-cyan { color: var(--neon-cyan); } .text-slate { color: var(--text-muted); }
        .block { display: block; } .mb-4 { margin-bottom: 16px; } .flex-between { display: flex; justify-content: space-between; align-items: center; }

        /* LAYOUT */
        .app-wrapper { min-height: 100vh; position: relative; background: radial-gradient(circle at center top, #111827 0%, var(--bg-dark) 100%); }
        .app-wrapper::before { content: ''; position: absolute; inset: 0; background: linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px); background-size: 40px 40px; pointer-events: none; z-index: 0; }
        .main-container { max-width: 1200px; margin: 0 auto; padding: 60px 24px; position: relative; z-index: 1; }

        /* NAVBAR */
        .cyber-nav { background: rgba(5, 5, 10, 0.8); backdrop-filter: blur(12px); border-bottom: 1px solid var(--border-dim); padding: 0 32px; height: 60px; display: flex; align-items: center; position: sticky; top: 0; z-index: 50; }
        .nav-logo { font-family: var(--font-mono); font-size: 20px; color: var(--text-main); letter-spacing: 2px; display: flex; align-items: center; gap: 12px; }
        .nav-logo span { color: var(--neon-cyan); text-shadow: 0 0 10px rgba(6, 182, 212, 0.5); }

        /* HERO & UPLOAD */
        .hero-section { text-align: center; margin-bottom: 60px; }
        .glitch-title { font-size: 56px; font-weight: 700; margin: 0 0 16px; text-transform: uppercase; letter-spacing: 4px; text-shadow: 0 0 20px rgba(99,102,241,0.4); }
        .hero-sub { color: var(--text-muted); font-size: 18px; max-width: 600px; margin: 0 auto; font-family: var(--font-mono); }

        .upload-console { background: var(--bg-panel); border: 1px solid var(--border-dim); border-radius: 4px; padding: 40px; box-shadow: inset 0 0 40px rgba(0,0,0,0.5), 0 20px 40px rgba(0,0,0,0.5); position: relative; }
        .upload-console::before { content: ''; position: absolute; top: -1px; left: -1px; width: 20px; height: 20px; border-top: 2px solid var(--neon-cyan); border-left: 2px solid var(--neon-cyan); }
        .upload-console::after { content: ''; position: absolute; bottom: -1px; right: -1px; width: 20px; height: 20px; border-bottom: 2px solid var(--neon-cyan); border-right: 2px solid var(--neon-cyan); }

        .ai-drop-zone { flex: 1; background: rgba(15, 23, 42, 0.4); border: 1px dashed var(--border-dim); padding: 40px 24px; text-align: center; cursor: pointer; transition: all 0.3s; position: relative; overflow: hidden; }
        .ai-drop-zone:hover, .ai-drop-zone.drag-active { border-color: var(--neon-indigo); background: rgba(99, 102, 241, 0.1); }
        .ai-drop-zone.has-file { border-color: #10B981; border-style: solid; background: rgba(16, 185, 129, 0.05); }
        .scanner-line { position: absolute; left: 0; right: 0; height: 2px; background: var(--neon-cyan); box-shadow: 0 0 10px var(--neon-cyan); opacity: 0; }
        .ai-drop-zone:hover .scanner-line { animation: scan 2s linear infinite; }
        
        .drop-icon { font-size: 32px; margin-bottom: 16px; color: var(--text-muted); transition: 0.3s; }
        .ai-drop-zone:hover .drop-icon { color: var(--neon-indigo); }
        .drop-label { font-family: var(--font-mono); font-size: 16px; color: var(--text-main); margin-bottom: 8px; letter-spacing: 1px; }
        .file-hint { color: var(--text-muted); font-size: 13px; }
        .file-success { color: #10B981; font-family: var(--font-mono); font-size: 14px; text-shadow: 0 0 10px rgba(16, 185, 129, 0.4); }

        .cyber-btn-primary { width: 100%; padding: 20px; background: transparent; border: 1px solid var(--neon-indigo); color: var(--neon-indigo); font-family: var(--font-mono); font-size: 18px; font-weight: 700; letter-spacing: 2px; cursor: pointer; position: relative; overflow: hidden; transition: 0.3s; text-transform: uppercase; margin-top: 32px; box-shadow: inset 0 0 10px rgba(99, 102, 241, 0.1); }
        .cyber-btn-primary::before { content: ''; position: absolute; top: 0; left: -100%; width: 100%; height: 100%; background: linear-gradient(90deg, transparent, rgba(99, 102, 241, 0.4), transparent); transition: 0.5s; }
        .cyber-btn-primary:hover:not(:disabled) { background: rgba(99, 102, 241, 0.1); box-shadow: inset 0 0 20px rgba(99, 102, 241, 0.3), 0 0 20px rgba(99, 102, 241, 0.2); }
        .cyber-btn-primary:hover:not(:disabled)::before { left: 100%; }
        .cyber-btn-primary:disabled { border-color: var(--border-dim); color: var(--text-muted); cursor: not-allowed; box-shadow: none; }

        /* TERMINAL TRACKER */
        .terminal-tracker { background: #000; border: 1px solid #333; margin-top: 32px; padding: 16px; font-family: var(--font-mono); }
        .terminal-header { display: flex; gap: 6px; align-items: center; border-bottom: 1px solid #333; padding-bottom: 12px; margin-bottom: 16px; }
        .terminal-header .dot { width: 10px; height: 10px; border-radius: 50%; }
        .dot.red { background: #EF4444; } .dot.yellow { background: #F59E0B; } .dot.green { background: #10B981; }
        .terminal-title { margin-left: auto; color: #666; font-size: 12px; letter-spacing: 2px; }
        .terminal-text { color: var(--neon-cyan); font-size: 14px; text-shadow: 0 0 8px rgba(6, 182, 212, 0.5); }
        .terminal-percent { color: #FFF; }
        .cyber-progress-bg { height: 2px; background: #222; margin-top: 8px; position: relative; }
        .cyber-progress-fill { height: 100%; background: var(--neon-cyan); box-shadow: 0 0 10px var(--neon-cyan); transition: width 0.3s; }

        /* VIEWER & HUD */
        .viewer-container { display: flex; flex-direction: column; gap: 24px; }
        .hud-header { background: rgba(10, 13, 26, 0.8); border: 1px solid var(--border-dim); padding: 40px; position: relative; overflow: hidden; }
        .hud-scan-line { position: absolute; left: 0; right: 0; top: 0; height: 100%; background: linear-gradient(to bottom, transparent, rgba(6, 182, 212, 0.05), transparent); animation: scan 4s linear infinite; pointer-events: none; }
        .hud-content { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 24px; margin-bottom: 40px; position: relative; z-index: 1; }
        .hud-eyebrow { font-family: var(--font-mono); color: var(--neon-indigo); font-size: 12px; letter-spacing: 3px; margin-bottom: 8px; }
        .hud-title { font-size: 40px; margin: 0 0 16px; letter-spacing: 2px; text-shadow: 0 0 20px rgba(255,255,255,0.2); }
        .hud-subtitle { display: flex; gap: 12px; flex-wrap: wrap; }
        .cyber-tag { font-family: var(--font-mono); font-size: 12px; color: var(--neon-cyan); border: 1px solid rgba(6, 182, 212, 0.3); padding: 4px 10px; background: rgba(6, 182, 212, 0.05); }
        
        .hud-metrics { display: flex; flex-direction: column; alignItems: flex-end; gap: 16px; }
        .cyber-score { text-align: center; border: 1px solid var(--neon-pink); padding: 12px 24px; box-shadow: inset 0 0 15px rgba(236, 72, 153, 0.1); background: rgba(236, 72, 153, 0.05); }
        .score-val { font-size: 32px; font-weight: 700; color: var(--neon-pink); text-shadow: 0 0 10px rgba(236, 72, 153, 0.5); line-height: 1; }
        .score-lbl { font-family: var(--font-mono); font-size: 10px; color: #FFF; margin-top: 8px; letter-spacing: 2px; }

        .hud-stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; border-top: 1px solid var(--border-dim); padding-top: 24px; position: relative; z-index: 1; }
        .hud-stat-box { border-left: 2px solid var(--neon-cyan); padding-left: 12px; }
        .hud-stat-lbl { font-family: var(--font-mono); font-size: 10px; color: var(--text-muted); letter-spacing: 1px; margin-bottom: 4px; }
        .hud-stat-val { font-size: 18px; font-weight: 600; color: #FFF; }

        /* CARDS */
        .holo-card { background: var(--bg-card); border: 1px solid var(--border-dim); margin-bottom: 24px; backdrop-filter: blur(10px); }
        .holo-card-header { display: flex; alignItems: center; gap: 16px; padding: 16px 24px; border-bottom: 1px solid var(--border-dim); background: rgba(255,255,255,0.02); }
        .icon-wrapper { width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; font-size: 16px; }
        .card-title { margin: 0; font-family: var(--font-mono); font-size: 16px; letter-spacing: 2px; color: #FFF; }
        .holo-card-body { padding: 24px; }

        .cyber-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 24px; }
        .cyber-flex-col { display: flex; flex-direction: column; gap: 24px; }

        /* TABS (WEB UI) */
        .web-tab-hidden { display: none; }
        .cyber-tabs { display: flex; gap: 2px; border-bottom: 1px solid var(--border-dim); margin-bottom: 32px; overflow-x: auto; padding-bottom: 1px; }
        .cyber-tabs::-webkit-scrollbar { display: none; }
        .cyber-tab { background: transparent; border: none; border-bottom: 2px solid transparent; color: var(--text-muted); font-family: var(--font-mono); font-size: 14px; padding: 16px 24px; cursor: pointer; transition: 0.3s; letter-spacing: 1px; white-space: nowrap; }
        .cyber-tab:hover { color: #FFF; background: rgba(255,255,255,0.02); }
        .cyber-tab.active { color: var(--neon-cyan); border-bottom-color: var(--neon-cyan); background: rgba(6, 182, 212, 0.05); text-shadow: 0 0 10px rgba(6, 182, 212, 0.3); }

        /* CONTENT STYLES */
        .cyber-summary { border-left: 4px solid var(--neon-indigo); padding: 24px 32px; background: linear-gradient(90deg, rgba(99, 102, 241, 0.1), transparent); margin-bottom: 32px; position: relative; }
        .summary-title { font-family: var(--font-mono); color: var(--neon-indigo); font-size: 14px; letter-spacing: 2px; margin-bottom: 12px; }
        .cyber-summary p { margin: 0; font-size: 16px; line-height: 1.8; color: #E2E8F0; }

        .cyber-table-wrapper { overflow-x: auto; }
        .cyber-table { width: 100%; border-collapse: collapse; font-family: var(--font-main); font-size: 15px; }
        .cyber-table th { text-align: left; padding: 16px; border-bottom: 1px solid var(--border-dim); color: var(--text-muted); font-family: var(--font-mono); font-size: 12px; letter-spacing: 1px; }
        .cyber-table td { padding: 16px; border-bottom: 1px solid rgba(255,255,255,0.03); }
        .cyber-table tr:hover td { background: rgba(255,255,255,0.02); }

        .causality-item { display: flex; gap: 20px; padding-bottom: 24px; border-bottom: 1px solid var(--border-dim); margin-bottom: 24px; }
        .causality-item:last-child { border: none; padding: 0; margin: 0; }
        .cau-num { font-family: var(--font-mono); font-size: 24px; color: var(--border-dim); font-weight: 700; -webkit-text-stroke: 1px #8B5CF6; }
        .cau-data h4 { margin: 0 0 8px; font-size: 18px; letter-spacing: 1px; }
        .cau-data p { margin: 0 0 16px; font-size: 15px; line-height: 1.6; }
        .cau-tags span { display: inline-block; background: rgba(139, 92, 246, 0.1); border: 1px solid rgba(139, 92, 246, 0.3); color: #C4B5FD; padding: 4px 12px; font-family: var(--font-mono); font-size: 11px; margin-right: 8px; }

        .cyber-list { margin: 0; padding-left: 20px; }
        .cyber-list li { margin-bottom: 12px; line-height: 1.6; font-size: 15px; color: #CBD5E1; }
        .cyber-list li::marker { color: var(--neon-cyan); }

        .corruption-item { display: flex; gap: 12px; padding: 12px; border-left: 2px solid #F59E0B; background: rgba(245, 158, 11, 0.05); margin-bottom: 12px; font-family: var(--font-mono); font-size: 13px; color: #FCD34D; }

        .cyber-label { font-family: var(--font-mono); font-size: 11px; color: var(--text-muted); letter-spacing: 2px; }
        .data-box { padding: 20px; border: 1px solid var(--border-dim); background: rgba(0,0,0,0.2); margin-bottom: 16px; }
        .impact-box { border-left-color: #EF4444; } .source-box { border-left-color: #10B981; } .thermal-box { border-left-color: #F59E0B; }
        .data-box h5 { margin: 0 0 16px; font-family: var(--font-mono); font-size: 13px; letter-spacing: 1px; }
        .impact-box h5 { color: #FCA5A5; } .source-box h5 { color: #6EE7B7; } .thermal-box h5 { color: #FCD34D; }

        .therm-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-family: var(--font-mono); font-size: 14px; margin-bottom: 16px; }
        .t-dot { display: inline-block; width: 6px; height: 6px; margin-right: 8px; box-shadow: 0 0 5px currentColor; }
        .t-dot.hot { background: #EF4444; color: #EF4444; } .t-dot.cold { background: #3B82F6; color: #3B82F6; } .t-dot.grey { background: #94A3B8; color: #94A3B8; }
        .t-interp { margin: 0; font-size: 14px; color: #94A3B8; font-style: italic; border-left: 1px solid var(--border-dim); padding-left: 16px; }

        .cyber-image-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; }
        .image-container { border: 1px solid var(--border-dim); background: #000; position: relative; }
        .image-caption { position: absolute; bottom: 0; left: 0; right: 0; background: rgba(0,0,0,0.8); backdrop-filter: blur(4px); padding: 8px; font-family: var(--font-mono); font-size: 10px; color: var(--neon-cyan); border-top: 1px solid rgba(6, 182, 212, 0.3); text-align: center; letter-spacing: 1px; }

        .protocol-tier { margin-bottom: 32px; }
        .tier-header { font-family: var(--font-mono); font-size: 14px; letter-spacing: 2px; margin-bottom: 16px; display: flex; align-items: center; }
        .glow-bar { width: 4px; height: 16px; margin-right: 12px; box-shadow: 0 0 10px currentColor; }
        .protocol-item { border: 1px solid var(--border-dim); border-left-width: 3px; background: rgba(0,0,0,0.3); padding: 20px; margin-bottom: 16px; }
        .protocol-item h4 { margin: 0 0 8px; font-size: 16px; letter-spacing: 1px; }

        .audit-item { display: flex; justify-content: space-between; padding: 16px; border: 1px solid var(--border-dim); background: rgba(0,0,0,0.2); }
        .audit-item.warn { border-color: rgba(245, 158, 11, 0.3); background: rgba(245, 158, 11, 0.05); }
        .audit-lbl { font-family: var(--font-mono); font-size: 13px; color: var(--text-muted); text-transform: uppercase; }
        .audit-val { font-weight: 700; font-size: 14px; }
        .warn .audit-val { color: #FCD34D; text-shadow: 0 0 10px rgba(245, 158, 11, 0.3); }
        .safe .audit-val { color: #10B981; }

        .cyber-action-btn { background: transparent; border: 1px solid var(--border-dim); color: var(--text-main); font-family: var(--font-mono); padding: 10px 20px; font-size: 13px; letter-spacing: 1px; cursor: pointer; transition: 0.3s; display: flex; gap: 8px; align-items: center; }
        .cyber-action-btn:hover { background: rgba(255,255,255,0.05); border-color: rgba(255,255,255,0.2); }
        .btn-neon { border-color: var(--neon-cyan); color: var(--neon-cyan); box-shadow: inset 0 0 10px rgba(6, 182, 212, 0.1); }
        .btn-neon:hover { background: rgba(6, 182, 212, 0.1); box-shadow: inset 0 0 15px rgba(6, 182, 212, 0.2), 0 0 15px rgba(6, 182, 212, 0.2); }

        /* --- THE MAGIC PRINT FIX --- */
        /* Placed off-screen so images preload before printing! */
        .screen-only-hide { 
          position: absolute; 
          left: -9999px; 
          top: -9999px; 
          visibility: hidden; 
          height: 0; 
          overflow: hidden; 
        }

        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          
          /* Restore visibility for the formal print layout */
          .screen-only-hide { 
            position: relative !important; 
            left: 0 !important; 
            top: 0 !important; 
            visibility: visible !important; 
            height: auto !important; 
            overflow: visible !important; 
          }
          
          /* Hide the web dashboard completely */
          .no-print, .print-hidden, .app-wrapper nav, .app-wrapper > .main-container > .animate-slide-up > .no-print, .viewer-container > .print-hidden { display: none !important; }
          .print-break { page-break-before: always; margin-top: 40px; }
          .avoid-break { page-break-inside: avoid; }
          
          /* Force Light Mode for Printing */
          body, .app-wrapper { background: #FFFFFF !important; color: #000000 !important; margin: 0 !important; padding: 0 !important; }
          .main-container { max-width: 100% !important; padding: 0 !important; }
          
          /* Formal Report Styles matching Main DDR.pdf */
          .formal-print-ui {
            font-family: Arial, Helvetica, sans-serif !important;
            color: #000000 !important;
            width: 100% !important;
          }
          .a4-page {
            width: 100%;
            page-break-after: always;
            padding: 20mm 20mm 30mm 20mm;
            position: relative;
            background: white !important;
          }
          .a4-page:last-child { page-break-after: auto; }
          
          /* Repeating Headers/Footers */
          .print-header {
            border-bottom: 2px solid #E46C0A;
            padding-bottom: 5px;
            margin-bottom: 20px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            font-size: 10px;
            color: #555;
          }
          .print-header-title { font-weight: bold; color: #E46C0A; font-size: 14px; }
          
          .print-footer {
            position: absolute; bottom: 10mm; left: 20mm; right: 20mm;
            border-top: 1px solid #E46C0A; padding-top: 5px;
            display: flex; justify-content: space-between;
            font-size: 10px; color: #E46C0A; font-weight: bold;
          }
          
          /* Typography */
          .sec-heading { font-size: 16px; color: #E46C0A !important; text-transform: uppercase; border-bottom: 2px solid #E46C0A; padding-bottom: 5px; margin-bottom: 15px; font-weight: bold; }
          .sub-heading { font-size: 14px; font-weight: bold; margin-bottom: 10px; color: #000 !important; }
          .doc-text { font-size: 12px; line-height: 1.6; margin-bottom: 15px; text-align: justify; }
          
          /* Tables */
          .ur-table, .ur-table-green { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 20px; }
          .ur-table td, .ur-table th, .ur-table-green td, .ur-table-green th { border: 1px solid #000 !important; padding: 8px; }
          .ur-table td:first-child { font-weight: bold; }
          .ur-table-green th { background-color: #92D050 !important; color: #000 !important; }
          .ur-table-green td { background-color: #EBF1DE !important; color: #000 !important; }
          
          .doc-list { font-size: 12px; line-height: 1.6; margin: 0 0 15px 20px; padding: 0; }
          .doc-list li { margin-bottom: 8px; }
          
          .print-img-wrapper { margin-bottom: 15px; page-break-inside: avoid; }
          .print-img-wrapper img { max-height: 250px; width: 100%; object-fit: contain; border: 1px solid #000; }
          .print-img-caption { font-size: 11px; font-weight: bold; margin-top: 5px; color: #000; text-transform: uppercase; text-align: center; }
        }
      `}</style>

      <div className="app-wrapper">
        {/* Navbar */}
        <nav className="cyber-nav no-print">
          <div className="nav-logo">
            <span>⎈</span> URBANROOF // SYSTEM
          </div>
        </nav>

        <div className="main-container">
          {/* Upload Panel */}
          {!result && (
            <div className="animate-slide-up">
              <div className="hero-section">
                <h1 className="glitch-title">Diagnostic Core</h1>
                <p className="hero-sub">
                  Ingest raw telemetry. AI pattern recognition initialized. Awaiting PDF data packets for structural synthesis.
                </p>
              </div>

              <div className="upload-console">
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginBottom: 32 }}>
                  <DropZone label="VISUAL_VECTORS.pdf" icon="▤" file={inspFile} onFile={setInspFile} hint="Drop Inspection Report" />
                  <DropZone label="THERMAL_VECTORS.pdf" icon="♨" file={thermFile} onFile={setThermFile} hint="Drop FLIR/Thermal Report" />
                </div>
                
                <button className="cyber-btn-primary" onClick={generate} disabled={!canGenerate}>
                  {loading ? "PROCESSING_DATA_PACKETS..." : "EXECUTE_DIAGNOSTICS"}
                </button>

                {loading && <ProgressTracker step={step} />}
                
                {error && (
                  <div className="animate-slide-up" style={{ padding: "16px 20px", background: "rgba(239, 68, 68, 0.1)", border: "1px solid #EF4444", color: "#FCA5A5", marginTop: 24, fontFamily: "var(--font-mono)" }}>
                    <strong>[SYS_ERR]</strong> {error}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Results Viewer */}
          {result && (
            <div className="animate-slide-up">
              <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32, flexWrap: "wrap", gap: 16 }}>
                <div>
                  <h2 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase" }}>Synthesis Complete</h2>
                  <p style={{ margin: 0, color: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: 13 }}>SESSION_ID: {result.session_id} // READY FOR EXPORT</p>
                </div>
                
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  <button className="cyber-action-btn btn-neon" onClick={() => window.print()}>
                    [🖨️] EXPORT_PDF
                  </button>
                  <button className="cyber-action-btn" onClick={() => {
                    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(result.ddr, null, 2));
                    const a = document.createElement('a');
                    a.href = dataStr; a.download = `URBANROOF_SYS_${result.session_id}.json`; a.click();
                  }}>
                    [📥] DL_RAW_JSON
                  </button>
                  <button className="cyber-action-btn" onClick={() => { setResult(null); setInspFile(null); setThermFile(null); setStep(0); }}>
                    [↺] RESET_CORE
                  </button>
                </div>
              </div>
              
              <DDRViewer ddr={result.ddr} imageMap={result.image_map} stats={result.stats} sessionId={result.session_id} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}