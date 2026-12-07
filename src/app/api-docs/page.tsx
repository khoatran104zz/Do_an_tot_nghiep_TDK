'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';

declare global {
  interface Window {
    SwaggerUIBundle?: any;
    SwaggerUIStandalonePreset?: any;
  }
}

export default function ApiDocsPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const cssId = 'swagger-ui-css';
    if (!document.getElementById(cssId)) {
      const link = document.createElement('link');
      link.id = cssId;
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui.css';
      document.head.appendChild(link);
    }

    const initSwagger = () => {
      if (!window.SwaggerUIBundle || !containerRef.current) return;
      window.SwaggerUIBundle({
        url: '/api/openapi.json',
        domNode: containerRef.current,
        deepLinking: true,
        presets: [
          window.SwaggerUIBundle.presets.apis,
          window.SwaggerUIStandalonePreset,
        ].filter(Boolean),
        layout: 'BaseLayout',
        docExpansion: 'list',
        filter: true,
        persistAuthorization: true,
      });
    };

    const scriptId = 'swagger-ui-bundle-js';
    if (window.SwaggerUIBundle) {
      initSwagger();
    } else if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui-bundle.js';
      script.async = true;
      script.onload = initSwagger;
      document.body.appendChild(script);
    }
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Swagger Bar matching SmartBear Swagger UI Header */}
      <header className="bg-[#1b1b1b] text-white px-6 py-3 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#85ea2d] text-[#1b1b1b] font-black text-xs">
              {`{...}`}
            </span>
            <span className="font-bold text-base tracking-tight">Swagger</span>
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              • K-Home OpenAPI 3.0
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <a
            href="/api/openapi.json"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            <span>openapi.json</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0F6B4F] hover:bg-[#0d5941] text-white font-semibold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Về hệ thống K-Home</span>
          </Link>
        </div>
      </header>

      {/* Swagger UI Mount Container */}
      <main className="max-w-7xl mx-auto px-4 py-4">
        <div ref={containerRef} id="swagger-ui" />
      </main>
    </div>
  );
}
