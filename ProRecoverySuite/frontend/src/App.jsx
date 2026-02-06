import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [drives, setDrives] = useState([]);
  const [selectedDrive, setSelectedDrive] = useState("");
  const [outputPath, setOutputPath] = useState("");
  const [logs, setLogs] = useState(["System Initialized. Waiting for command..."]);
  const [status, setStatus] = useState("READY");
  const [isScanning, setIsScanning] = useState(false);

  // Filters State
  const [filters, setFilters] = useState({
    'JPG': true, 'PNG': true, 'GIF': false,
    'PDF': true, 'DOCX_ZIP': true,
    'MP3': false, 'MP4': false, 'WAV': false, 'MKV': false,
    'EXE': false, 'SQLITE': false
  });

  useEffect(() => {
    // Wait for Eel to be ready
    if (window.eel) {
      window.eel.expose(addLog, 'add_log');
      window.eel.expose(updateStatus, 'update_status');
      window.eel.expose(updateProgress, 'update_progress');
      refreshDrives();
    }
  }, []);

  const refreshDrives = async () => {
    if (!window.eel) return;
    const sysDrives = await window.eel.get_system_drives()();
    setDrives(sysDrives);
    if(sysDrives.length > 0 && selectedDrive === "") {
        setSelectedDrive(sysDrives[0]);
    }
  };

  const addLog = (msg) => {
    setLogs(prev => {
        const newLogs = [...prev, msg];
        return newLogs.slice(-8); // Keep last 8 logs
    });
  };
  
  const updateStatus = (msg) => setStatus(msg);
  const updateProgress = (isActive) => setIsScanning(isActive);

  const toggleFilter = (key) => setFilters({...filters, [key]: !filters[key]});

  const browseFolder = async () => {
    const path = await window.eel.browse_output_folder()();
    if(path) setOutputPath(path);
  };

  const startScan = async () => {
    if(!selectedDrive) return alert("Error: No Drive Selected! Please insert a drive and click refresh.");
    if(!outputPath) return alert("Error: Please select a destination folder.");
    
    const activeFilters = Object.keys(filters).filter(k => filters[k]);
    if(activeFilters.length === 0) return alert("Select at least one file type!");
    
    setIsScanning(true);
    setLogs([]);
    await window.eel.start_recovery(selectedDrive, outputPath, activeFilters)();
  };

  return (
    <div className="layout">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="brand">
          <div className="logo-icon"></div>
          <h2>RECOVERY<br/><span>SUITE PRO</span></h2>
        </div>
        
        <nav className="nav-menu">
            <div className="nav-item active">Dashboard</div>
            <div className="nav-item disabled">Deep Scan (Pro)</div>
            <div className="nav-item disabled">Hex Viewer (Pro)</div>
        </nav>
        
        <div className="sys-info">
             v2.5.0 Stable<br/>Engine: Python/Raw
        </div>
      </div>

      {/* Main Content */}
      <div className="main">
        <div className="header">
            <h1>Data Recovery Console</h1>
            <div className={`status-badge ${isScanning ? 'pulse' : ''}`}>
                {isScanning ? 'SCANNING ACTIVE' : 'SYSTEM IDLE'}
            </div>
        </div>

        <div className="grid-container">
            {/* Config Card */}
            <div className="card config-card">
                <h3>1. Configuration</h3>
                
                <div className="control-group">
                    <label>Source Drive</label>
                    <div className="input-row">
                        <select value={selectedDrive} onChange={e => setSelectedDrive(e.target.value)}>
                            {drives.length === 0 ? <option>No Drives Found</option> : 
                                drives.map(d => <option key={d} value={d}>Local Disk ({d}:)</option>)
                            }
                        </select>
                        <button onClick={refreshDrives} className="btn-icon" title="Refresh Drives">↻</button>
                    </div>
                </div>

                <div className="control-group">
                    <label>Destination Folder</label>
                    <div className="input-row">
                        <input type="text" value={outputPath} placeholder="Select folder..." readOnly />
                        <button onClick={browseFolder} className="btn-secondary">Browse</button>
                    </div>
                </div>
            </div>

            {/* Filters Card */}
            <div className="card filter-card">
                <h3>2. File Signatures</h3>
                <div className="filter-grid">
                    {Object.keys(filters).map(f => (
                        <button 
                            key={f} 
                            className={`chip ${filters[f] ? 'active' : ''}`}
                            onClick={() => toggleFilter(f)}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>
        </div>

        {/* Action Card */}
        <div className="card action-card">
            <div className="monitor-screen">
                <div className="log-output">
                    {logs.map((l, i) => <div key={i} className="log-line"><span>&gt;</span> {l}</div>)}
                </div>
                <div className="status-text">{status}</div>
            </div>

            <button onClick={startScan} disabled={isScanning} className="btn-start">
                {isScanning ? "PROCESSING SECTORS..." : "INITIATE RECOVERY"}
            </button>
        </div>
      </div>
    </div>
  );
}

export default App;