import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './BuildInfo.css';

function BuildInfo() {
    const [buildInfo, setBuildInfo] = useState(null);
    const navigate = useNavigate();
    const clickCountRef = useRef(0);
    const resetTimerRef = useRef(null);

    useEffect(() => {
        const load = () => {
            // build.json is not hashed but the host caches it for ten minutes, so the default cache is right.
            fetch('/build.json')
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`Build info request failed: ${response.status}`);
                    }
                    return response.json();
                })
                .then(setBuildInfo)
                .catch(() => {
                    setBuildInfo({
                        version: '1.0.0-dev',
                        buildTime: new Date().toISOString(),
                        buildNumber: 'dev'
                    });
                });
        };
        // The footer line is not needed for the first paint: wait until the page is idle.
        if (typeof window.requestIdleCallback === 'function') {
            const id = window.requestIdleCallback(load);
            return () => window.cancelIdleCallback(id);
        }
        const id = setTimeout(load, 2000);
        return () => clearTimeout(id);
    }, []);

    const handleBuildClick = (e) => {
        e.preventDefault();
        clickCountRef.current += 1;

        if (resetTimerRef.current) {
            clearTimeout(resetTimerRef.current);
        }

        if (clickCountRef.current >= 3) {
            clickCountRef.current = 0;
            navigate('/admin/');
        } else {
            resetTimerRef.current = setTimeout(() => {
                clickCountRef.current = 0;
            }, 1000);
        }
    };

    if (!buildInfo) return null;

    return (
        <div className="build-info">
            <span
                className="build-version"
                onClick={handleBuildClick}
                style={{ cursor: 'pointer', userSelect: 'none' }}
                title="Klicka 3 gånger för Admin"
            >
                v{buildInfo.version}
            </span>
            <span className="build-credit">
                Skapad av Måns Wiklund
            </span>
        </div>
    );
}

export default BuildInfo;
