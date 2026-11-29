window.__ModuleLoader__.load({
  id: '@juzi/dsh-breeze',
  factory: require => {
    const React = require('react');
    const h = React.createElement;
    const ID = '@juzi/dsh-breeze';
    const VIEW_ID = 'juzi-breeze';

    const EXPRESSION_TAGS = ['[笑]', '[叹气]', '[轻声]', '[停顿]'];

    const DEFAULT_EMOTION_PRESETS = [
      { id: 'natural', label: '日常自然', instruction: '自然亲切，像平时面对面聊天一样轻松自然' },
      { id: 'happy', label: '元气开心', instruction: '元气满满，开心活泼，语调轻快上扬，带着笑意' },
      { id: 'coquettish', label: '撒娇粘人', instruction: '软糯撒娇，尾音微微上扬，带着一点粘人和讨好感' },
      { id: 'sleepy', label: '深夜困倦', instruction: '深夜轻声细语，带一点困倦和慵懒，温柔放慢语速' },
      { id: 'sassy', label: '小脾气吐槽', instruction: '傲娇小脾气，故作嫌弃地小声吐槽，但语气依然可爱' },
      { id: 'gentle', label: '温柔安慰', instruction: '温柔体贴，轻声安抚鼓励，让人感到安心和放松' },
    ];

    const DESIGN_TEMPLATES = [
      {
        label: '温柔邻家姐姐',
        desc: '温柔亲切的邻家姐姐音，声音清澈柔和，语速适中，带有治愈的微笑感',
      },
      {
        label: '元气少女偶像',
        desc: '元气活泼的二次元少女音色，清脆甜美，尾音俏皮上扬，充满活力',
      },
      {
        label: '清冷御姐',
        desc: '清冷知性的成熟御姐音，声线沉稳有磁性，吐字清晰，从容优雅',
      },
      {
        label: '慵懒深夜电台',
        desc: '慵懒温柔的深夜电台女主播，柔和低沉，略带呼吸感与安抚感',
      },
    ];

    const FRUSTRATION_RE =
      /(报错|失败|崩了|挂了|不通|卡住|为什么又|怎么又|头大|心累|烦死|崩溃|救命|搞不定|睡不着|好累|难受|郁闷|bug|error|exception|failed|crash|panic)/i;

    const css = `
      .jbx{
        --jbx-text:var(--dsw-alias-label-primary,#1f2329);
        --jbx-muted:var(--dsw-alias-label-secondary,#7a808d);
        --jbx-line:var(--dsw-alias-border-l2,#e5e7ec);
        --jbx-bg:var(--dsw-alias-bg-layer-1,#ffffff);
        --jbx-sub:var(--dsw-alias-bg-layer-2,#f7f8fa);
        --jbx-accent:var(--dsw-alias-brand-primary,#3c70d9);
        --jbx-good:#129a50;
        --jbx-warn:#c87d16;
        --jbx-bad:#d83931;
        color:var(--jbx-text);
        font-family:inherit;
        font-size:14px;
        line-height:1.6;
        height:100%;
        max-height:100%;
        width:100%;
        flex:1;
        min-height:0;
        overflow-y:auto;
        overflow-x:hidden;
        padding:26px 28px 48px;
        box-sizing:border-box;
        scrollbar-width:thin;
      }
      .jbx > *{
        max-width:820px;
      }
      html[data-ds-dark-theme] .jbx,
      body[data-ds-dark-theme] .jbx,
      html[data-ds-dark-theme] .jbx-dock,
      body[data-ds-dark-theme] .jbx-dock,
      html[data-ds-dark-theme] .jbx-act-btn,
      body[data-ds-dark-theme] .jbx-act-btn,
      html[data-ds-dark-theme] .jbx-trigger-wrap,
      body[data-ds-dark-theme] .jbx-trigger-wrap,
      html[data-ds-dark-theme] .jbx-cfg-card,
      body[data-ds-dark-theme] .jbx-cfg-card{
        --jbx-text:var(--dsw-alias-label-primary,#e6e8ee);
        --jbx-muted:var(--dsw-alias-label-secondary,#8f95a3);
        --jbx-line:var(--dsw-alias-border-l2,#2c3039);
        --jbx-bg:var(--dsw-alias-bg-layer-1,#181a20);
        --jbx-sub:var(--dsw-alias-bg-layer-2,#20232b);
        --jbx-accent:var(--dsw-alias-brand-primary,#5c8df6);
        --jbx-good:#38c775;
        --jbx-warn:#eba338;
        --jbx-bad:#f2635c;
      }
      .jbx *{box-sizing:border-box}
      .jbx h1{font-size:21px;margin:0;font-weight:600;display:flex;align-items:center;gap:9px;letter-spacing:-.01em}
      .jbx h2{font-size:15px;margin:0;font-weight:600;display:flex;align-items:center;gap:8px}
      .jbx-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .jbx-grow{flex:1;min-width:0}
      .jbx-muted{color:var(--jbx-muted);font-size:12px}
      .jbx-card{border:1px solid var(--jbx-line);border-radius:12px;padding:16px 18px;margin-top:14px;background:var(--jbx-bg)}
      .jbx-drawer{border:1px dashed var(--jbx-line);border-radius:10px;padding:12px 14px;margin-top:12px;background:var(--jbx-sub)}
      .jbx-credits-wrap{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-top:2px}
      .jbx-credits{font-size:38px;font-weight:650;line-height:1.1;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
      .jbx-chip{display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border-radius:999px;border:1px solid var(--jbx-line);font-size:12px;color:var(--jbx-muted);background:var(--jbx-sub);white-space:nowrap}
      .jbx-chip[data-ok=true]{color:var(--jbx-good);border-color:color-mix(in srgb,var(--jbx-good) 36%,transparent);background:color-mix(in srgb,var(--jbx-good) 7%,transparent)}
      .jbx-chip[data-warn=true]{color:var(--jbx-warn);border-color:color-mix(in srgb,var(--jbx-warn) 42%,transparent);background:color-mix(in srgb,var(--jbx-warn) 8%,transparent)}
      .jbx-chip[data-bad=true]{color:var(--jbx-bad);border-color:color-mix(in srgb,var(--jbx-bad) 40%,transparent);background:color-mix(in srgb,var(--jbx-bad) 8%,transparent)}
      .jbx button,.jbx a.jbx-btn{font:inherit;font-size:13px;color:inherit;text-decoration:none;border:1px solid var(--jbx-line);background:var(--jbx-bg);border-radius:8px;padding:5px 12px;cursor:pointer;min-height:32px;display:inline-flex;align-items:center;gap:5px;transition:background .12s,border-color .12s,color .12s}
      .jbx button:hover:not(:disabled),.jbx a.jbx-btn:hover{background:color-mix(in srgb,var(--jbx-text) 6%,transparent)}
      .jbx button:disabled{opacity:.45;cursor:default}
      .jbx button[data-primary=true]{background:var(--jbx-text);color:var(--jbx-bg);border-color:var(--jbx-text);font-weight:500}
      .jbx button[data-primary=true]:hover:not(:disabled){opacity:.9;background:var(--jbx-text)}
      .jbx button[data-active=true]{color:var(--jbx-accent);border-color:color-mix(in srgb,var(--jbx-accent) 55%,transparent);background:color-mix(in srgb,var(--jbx-accent) 10%,transparent);font-weight:500}
      .jbx button[data-danger=true]:hover:not(:disabled){color:var(--jbx-bad);border-color:color-mix(in srgb,var(--jbx-bad) 45%,transparent);background:color-mix(in srgb,var(--jbx-bad) 8%,transparent)}
      .jbx button[data-mini=true],.jbx a.jbx-btn[data-mini=true]{min-height:24px;padding:2px 8px;font-size:12px;border-radius:6px;background:var(--jbx-sub)}
      .jbx input,.jbx textarea,.jbx select{font:inherit;font-size:13px;color:inherit;border:1px solid var(--jbx-line);border-radius:8px;background:var(--jbx-bg);padding:7px 10px;min-width:0;outline:none;transition:border-color .12s}
      .jbx input:focus,.jbx textarea:focus,.jbx select:focus{border-color:var(--jbx-accent)}
      .jbx input[type=text],.jbx input[type=password]{flex:1}
      .jbx input[type=range]{padding:0;border:0;background:transparent;accent-color:var(--jbx-accent);cursor:pointer}
      .jbx textarea{width:100%;min-height:70px;resize:vertical;line-height:1.55}
      .jbx-note{font-size:12.5px;border-radius:8px;padding:9px 12px;margin-top:12px;border:1px solid color-mix(in srgb,var(--jbx-good) 32%,transparent);background:color-mix(in srgb,var(--jbx-good) 8%,transparent);color:var(--jbx-text)}
      .jbx-note[data-error=true]{border-color:color-mix(in srgb,var(--jbx-bad) 36%,transparent);background:color-mix(in srgb,var(--jbx-bad) 9%,transparent)}
      .jbx-audio-box{margin-top:12px;padding:10px 12px;border-radius:10px;border:1px solid var(--jbx-line);background:var(--jbx-sub)}
      .jbx-audio{width:100%;height:36px;margin-top:6px}
      .jbx-history{margin-top:14px;border-top:1px solid var(--jbx-line);padding-top:12px}
      .jbx-history-list{display:flex;flex-direction:column;gap:6px;margin-top:8px}
      .jbx-history-item{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:8px;border:1px solid var(--jbx-line);background:var(--jbx-sub);font-size:12.5px}
      .jbx-history-text{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .jbx-ledger{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-top:12px}
      .jbx-ledger-col{border:1px solid var(--jbx-line);border-radius:10px;padding:10px 12px;background:var(--jbx-sub);max-height:210px;overflow-y:auto}
      .jbx-ledger-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px dashed color-mix(in srgb,var(--jbx-line) 70%,transparent);font-size:12px}
      .jbx-ledger-item:last-child{border-bottom:0}
      .jbx-grid-2x2{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin-top:10px}
      .jbx-toggle-tile{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;border:1px solid var(--jbx-line);background:var(--jbx-sub)}
      .jbx-toggle-title{font-size:13px;font-weight:500;color:var(--jbx-text)}
      .jbx-toggle-sub{font-size:11.5px;color:var(--jbx-muted);margin-top:2px}
      .jbx-subtabs{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;padding-bottom:10px;border-bottom:1px solid var(--jbx-line)}
      .jbx-voice-list{display:flex;flex-direction:column;gap:7px;margin-top:10px;max-height:240px;overflow-y:auto;padding-right:2px}
      .jbx-voice-item{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:9px;border:1px solid var(--jbx-line);background:var(--jbx-sub);font-size:12.5px;flex-wrap:wrap}
      .jbx-voice-meta{flex:1;min-width:160px}
      .jbx-cand-list{display:flex;flex-direction:column;gap:8px;margin-top:10px}
      .jbx-cand-item{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:9px;border:1px solid var(--jbx-line);background:var(--jbx-sub);font-size:12.5px}
      .jbx-foot{margin-top:18px;font-size:11.5px;color:var(--jbx-muted);line-height:1.55}
      .jbx-mono{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11.5px}

      /* Package A: Conversation Assistant Action Button & Composer Voice Bar */
      .jbx-act-btn{
        --jbx-text:var(--dsw-alias-label-primary,#1f2329);
        --jbx-muted:var(--dsw-alias-label-secondary,#7a808d);
        --jbx-line:var(--dsw-alias-border-l2,#e5e7ec);
        --jbx-accent:var(--dsw-alias-brand-primary,#3c70d9);
        display:inline-flex;
        align-items:center;
        gap:4px;
        height:24px;
        padding:0 8px;
        border-radius:6px;
        border:1px solid transparent;
        background:transparent;
        color:var(--jbx-muted);
        font:inherit;
        font-size:12px;
        cursor:pointer;
        transition:background .12s,color .12s,border-color .12s;
      }
      .jbx-act-btn:hover{
        color:var(--jbx-text);
        background:color-mix(in srgb,var(--jbx-text) 6%,transparent);
      }
      .jbx-act-btn[data-active=true]{
        color:var(--jbx-accent);
        border-color:color-mix(in srgb,var(--jbx-accent) 40%,transparent);
        background:color-mix(in srgb,var(--jbx-accent) 10%,transparent);
      }
      @keyframes jbx-dock-in{
        from{opacity:0;transform:translateY(4px)}
        to{opacity:1;transform:translateY(0)}
      }
      @keyframes jbx-dot-pulse{
        0%,100%{transform:scale(1);opacity:1}
        50%{transform:scale(1.25);opacity:.72}
      }
      .jbx-dock{
        --jbx-text:var(--dsw-alias-label-primary,#1f2329);
        --jbx-muted:var(--dsw-alias-label-secondary,#7a808d);
        --jbx-line:var(--dsw-alias-border-l2,#e5e7ec);
        --jbx-bg:var(--dsw-alias-bg-layer-1,#ffffff);
        --jbx-sub:var(--dsw-alias-bg-layer-2,#f7f8fa);
        --jbx-accent:var(--dsw-alias-brand-primary,#3c70d9);
        --jbx-good:#129a50;
        --jbx-bad:#d83931;
        width:calc(100% - (2 * var(--dsh-composer-side-clearance,0px)) - (2 * var(--dsh-composer-dock-inset,0px)));
        max-width:calc(var(--dsh-composer-card-max-width,100%) - (2 * var(--dsh-composer-dock-inset,0px)));
        box-sizing:border-box;
        display:flex;
        align-items:center;
        gap:8px;
        flex-wrap:wrap;
        padding:5px 10px;
        margin:0 auto 6px;
        border-radius:10px;
        border:1px solid var(--jbx-line);
        background:var(--jbx-sub);
        color:var(--jbx-text);
        font-size:12px;
        line-height:1.4;
        animation:jbx-dock-in .16s ease-out;
      }
      .jbx-dock[data-error=true]{
        border-color:color-mix(in srgb,var(--jbx-bad) 42%,transparent);
        background:color-mix(in srgb,var(--jbx-bad) 7%,var(--jbx-sub));
      }
      .jbx-dock-status{
        display:inline-flex;
        align-items:center;
        gap:6px;
        min-width:0;
        flex:1;
      }
      .jbx-dock-text{
        min-width:0;
        overflow:hidden;
        text-overflow:ellipsis;
        white-space:nowrap;
        color:var(--jbx-text);
      }
      .jbx-dock-badge{
        display:inline-flex;
        align-items:center;
        gap:5px;
        padding:2px 8px;
        border-radius:999px;
        border:1px solid var(--jbx-line);
        background:var(--jbx-bg);
        color:var(--jbx-text);
        font:inherit;
        font-size:11.5px;
        font-weight:500;
        cursor:pointer;
        white-space:nowrap;
      }
      .jbx-dock-badge:hover{
        border-color:var(--jbx-accent);
        color:var(--jbx-accent);
      }
      .jbx-dock-pill{
        display:inline-flex;
        align-items:center;
        gap:4px;
        padding:2px 8px;
        border-radius:999px;
        border:1px solid var(--jbx-line);
        background:var(--jbx-bg);
        color:var(--jbx-muted);
        font:inherit;
        font-size:11.5px;
        cursor:pointer;
        white-space:nowrap;
      }
      .jbx-dock-pill:hover{
        color:var(--jbx-text);
      }
      .jbx-dock-pill[data-on=true]{
        color:var(--jbx-accent);
        border-color:color-mix(in srgb,var(--jbx-accent) 45%,transparent);
        background:color-mix(in srgb,var(--jbx-accent) 9%,transparent);
      }
      .jbx-dock-playing{
        display:inline-flex;
        align-items:center;
        gap:5px;
        padding:2px 9px;
        border-radius:999px;
        border:1px solid color-mix(in srgb,var(--jbx-accent) 55%,transparent);
        background:color-mix(in srgb,var(--jbx-accent) 14%,transparent);
        color:var(--jbx-accent);
        font:inherit;
        font-size:11.5px;
        font-weight:500;
        cursor:pointer;
        white-space:nowrap;
      }

      /* Composer Right Trigger & Quick Popover */
      .jbx-trigger-wrap{
        --jbx-text:var(--dsw-alias-label-primary,#1f2329);
        --jbx-muted:var(--dsw-alias-label-secondary,#7a808d);
        --jbx-line:var(--dsw-alias-border-l2,#e5e7ec);
        --jbx-bg:var(--dsw-alias-bg-layer-1,#ffffff);
        --jbx-sub:var(--dsw-alias-bg-layer-2,#f7f8fa);
        --jbx-accent:var(--dsw-alias-brand-primary,#3c70d9);
        --jbx-good:#129a50;
        --jbx-bad:#d83931;
        position:relative;
        display:inline-flex;
        align-items:center;
      }
      .jbx-trigger-btn{
        position:relative;
        display:inline-flex;
        align-items:center;
        justify-content:center;
        width:28px;
        height:28px;
        padding:0;
        border-radius:8px;
        border:1px solid transparent;
        background:transparent;
        color:var(--jbx-muted);
        cursor:pointer;
        transition:background .12s,color .12s,border-color .12s;
      }
      .jbx-trigger-btn:hover{
        color:var(--jbx-text);
        background:var(--dsw-alias-bg-hover,color-mix(in srgb,var(--jbx-text) 7%,transparent));
      }
      .jbx-trigger-btn[data-active=true]{
        color:var(--jbx-accent);
        background:color-mix(in srgb,var(--jbx-accent) 10%,transparent);
      }
      .jbx-trigger-btn[data-open=true]{
        color:var(--jbx-text);
        border-color:var(--jbx-line);
        background:var(--dsw-alias-bg-hover,color-mix(in srgb,var(--jbx-text) 9%,transparent));
      }
      .jbx-trigger-dot{
        position:absolute;
        top:4px;
        right:4px;
        width:6px;
        height:6px;
        border-radius:999px;
        background:var(--jbx-accent);
        box-shadow:0 0 0 1.5px var(--jbx-bg);
      }
      .jbx-trigger-dot[data-playing=true]{
        background:var(--jbx-good);
        animation:jbx-dot-pulse 1.4s ease-in-out infinite;
      }
      .jbx-trigger-dot[data-error=true]{
        background:var(--jbx-bad);
      }
      .jbx-popover{
        position:absolute;
        right:0;
        bottom:calc(100% + 8px);
        z-index:60;
        width:276px;
        max-width:min(300px,calc(100vw - 24px));
        padding:12px;
        border-radius:12px;
        border:1px solid var(--jbx-line);
        background:var(--jbx-bg);
        color:var(--jbx-text);
        box-shadow:0 12px 32px rgba(0,0,0,.16);
        display:flex;
        flex-direction:column;
        gap:10px;
        font-size:12.5px;
        line-height:1.45;
        box-sizing:border-box;
      }
      .jbx-popover *{box-sizing:border-box}
      .jbx-pop-head{
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:8px;
        font-weight:600;
        font-size:13px;
      }
      .jbx-pop-row{
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:8px;
      }
      .jbx-pop-label{
        color:var(--jbx-muted);
        font-size:12px;
      }
      .jbx-pop-seg{
        display:inline-flex;
        align-items:center;
        gap:4px;
      }
      .jbx-pop-voices{
        display:flex;
        flex-wrap:wrap;
        gap:5px;
      }
      .jbx-pop-select{
        width:100%;
        font:inherit;
        font-size:12px;
        color:var(--jbx-text);
        background:var(--jbx-sub);
        border:1px solid var(--jbx-line);
        border-radius:8px;
        padding:5px 8px;
        outline:none;
      }
      .jbx-pop-select:focus{border-color:var(--jbx-accent)}
      .jbx-pop-foot{
        display:flex;
        align-items:center;
        gap:6px;
        padding-top:8px;
        border-top:1px solid var(--jbx-line);
      }
      .jbx-pop-action{
        flex:1;
        font:inherit;
        font-size:12px;
        color:var(--jbx-text);
        background:var(--jbx-sub);
        border:1px solid var(--jbx-line);
        border-radius:8px;
        padding:5px 10px;
        cursor:pointer;
        text-align:center;
        transition:background .12s,border-color .12s,color .12s;
      }
      .jbx-pop-action:hover{
        border-color:var(--jbx-accent);
        color:var(--jbx-accent);
      }
      .jbx-pop-action[data-danger=true]{
        color:var(--jbx-bad);
        border-color:color-mix(in srgb,var(--jbx-bad) 36%,transparent);
        background:color-mix(in srgb,var(--jbx-bad) 8%,transparent);
      }

      /* Plugin Manager Native Config Card (plugins.bundle.config) */
      .jbx-cfg-card{
        --jbx-text:var(--dsw-alias-label-primary,#1f2329);
        --jbx-muted:var(--dsw-alias-label-secondary,#7a808d);
        --jbx-line:var(--dsw-alias-border-l2,#e5e7ec);
        --jbx-bg:var(--dsw-alias-bg-layer-1,#ffffff);
        --jbx-sub:var(--dsw-alias-bg-layer-2,#f7f8fa);
        --jbx-accent:var(--dsw-alias-brand-primary,#3c70d9);
        --jbx-good:#129a50;
        --jbx-warn:#c87d16;
        --jbx-bad:#d83931;
        color:var(--jbx-text);
        font-family:inherit;
        font-size:13px;
        line-height:1.5;
        border:1px solid var(--jbx-line);
        border-radius:12px;
        padding:16px 18px;
        background:var(--jbx-bg);
        display:flex;
        flex-direction:column;
        gap:12px;
        box-sizing:border-box;
      }
      .jbx-cfg-card *{box-sizing:border-box}
      .jbx-cfg-head{
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:10px;
        flex-wrap:wrap;
      }
      .jbx-cfg-title{
        display:inline-flex;
        align-items:center;
        gap:7px;
        font-size:14px;
        font-weight:600;
      }
      .jbx-cfg-chips{
        display:flex;
        align-items:center;
        flex-wrap:wrap;
        gap:6px;
      }
      .jbx-cfg-grid{
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(210px,1fr));
        gap:10px;
      }
      .jbx-cfg-item{
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:10px;
        padding:10px 12px;
        border-radius:10px;
        border:1px solid var(--jbx-line);
        background:var(--jbx-sub);
      }
      .jbx-cfg-item-col{
        display:flex;
        flex-direction:column;
        gap:6px;
        padding:10px 12px;
        border-radius:10px;
        border:1px solid var(--jbx-line);
        background:var(--jbx-sub);
      }
      .jbx-cfg-label{font-size:13px;font-weight:500;color:var(--jbx-text)}
      .jbx-cfg-sub{font-size:11.5px;color:var(--jbx-muted)}
      .jbx-cfg-select{
        width:100%;
        font:inherit;
        font-size:12.5px;
        color:var(--jbx-text);
        background:var(--jbx-bg);
        border:1px solid var(--jbx-line);
        border-radius:8px;
        padding:6px 10px;
        outline:none;
      }
      .jbx-cfg-select:focus{border-color:var(--jbx-accent)}
      .jbx-cfg-btn{
        font:inherit;
        font-size:12.5px;
        color:var(--jbx-text);
        border:1px solid var(--jbx-line);
        background:var(--jbx-bg);
        border-radius:8px;
        padding:5px 12px;
        min-height:30px;
        cursor:pointer;
        display:inline-flex;
        align-items:center;
        gap:5px;
        transition:background .12s,border-color .12s,color .12s;
      }
      .jbx-cfg-btn:hover:not(:disabled){
        background:color-mix(in srgb,var(--jbx-text) 6%,transparent);
      }
      .jbx-cfg-btn:disabled{opacity:.45;cursor:default}
      .jbx-cfg-btn[data-active=true]{
        color:var(--jbx-accent);
        border-color:color-mix(in srgb,var(--jbx-accent) 55%,transparent);
        background:color-mix(in srgb,var(--jbx-accent) 10%,transparent);
        font-weight:500;
      }
      .jbx-cfg-btn[data-primary=true]{
        background:var(--jbx-text);
        color:var(--jbx-bg);
        border-color:var(--jbx-text);
        font-weight:500;
      }
      .jbx-cfg-btn[data-primary=true]:hover:not(:disabled){opacity:.9}
      .jbx-cfg-foot{
        display:flex;
        align-items:center;
        justify-content:flex-end;
        gap:8px;
        flex-wrap:wrap;
        padding-top:4px;
      }
      .jbx-cfg-note{
        font-size:12px;
        border-radius:8px;
        padding:7px 10px;
        border:1px solid color-mix(in srgb,var(--jbx-good) 32%,transparent);
        background:color-mix(in srgb,var(--jbx-good) 8%,transparent);
        color:var(--jbx-text);
      }
      .jbx-cfg-note[data-error=true]{
        border-color:color-mix(in srgb,var(--jbx-bad) 36%,transparent);
        background:color-mix(in srgb,var(--jbx-bad) 9%,transparent);
      }
    `;

    /* ---------------- Storage & Formatting Helpers ---------------- */

    function lsGet(key, fallback) {
      try {
        const raw = window.localStorage.getItem(key);
        if (raw === null || raw === undefined) return fallback;
        return JSON.parse(raw);
      } catch {
        return fallback;
      }
    }

    function lsSet(key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* ignore storage quota errors */
      }
    }

    function api(action, params = {}, post = false, signal) {
      const qs = post
        ? ''
        : new URLSearchParams(
            Object.entries(params).filter(([, v]) => v !== undefined && v !== ''),
          ).toString();
      const query = qs ? '?' + qs : '';
      const timeoutMs = ['status', 'pulse', 'clip_take', 'history'].includes(action)
        ? 12000
        : ['design', 'clone', 'design_save', 'speak', 'tts', 'checkin', 'export', 'import'].includes(
              action,
            )
          ? 120000
          : 45000;
      return fetch('api/juzi.breeze.' + action + query, {
        method: post ? 'POST' : 'GET',
        headers: post ? { 'content-type': 'application/json' } : undefined,
        body: post ? JSON.stringify(params) : undefined,
        credentials: 'same-origin',
        cache: 'no-store',
        signal: signal
          ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
          : AbortSignal.timeout(timeoutMs),
      }).then(async response => {
        const value = await response.json().catch(() => null);
        if (!response.ok || (value && value.ok === false)) {
          const error = Error((value && value.error) || '请求失败 (' + response.status + ')');
          error.status = response.status;
          throw error;
        }
        return value;
      });
    }

    function audioUrlOf(fileOrUrl, download = false) {
      if (!fileOrUrl) return '';
      if (/^https?:\/\//i.test(fileOrUrl) || fileOrUrl.startsWith('data:')) {
        return fileOrUrl;
      }
      if (fileOrUrl.includes('api/juzi.breeze.')) {
        if (download && !fileOrUrl.includes('download=1')) {
          return fileOrUrl + (fileOrUrl.includes('?') ? '&' : '?') + 'download=1';
        }
        return fileOrUrl;
      }
      const enc = encodeURIComponent(fileOrUrl);
      return `api/juzi.breeze.audio?file=${enc}&name=${enc}${download ? '&download=1' : ''}`;
    }

    function fmtDate(value) {
      try {
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) return String(value);
        const pad = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      } catch {
        return String(value);
      }
    }

    function fmtReset(value) {
      try {
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) return String(value);
        const pad = n => String(n).padStart(2, '0');
        return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
      } catch {
        return String(value);
      }
    }

    function daysUntil(value) {
      if (!value) return null;
      const ms = Date.parse(value) - Date.now();
      if (!Number.isFinite(ms)) return null;
      return Math.ceil(ms / 86400000);
    }

    function notify(title, body) {
      try {
        if (typeof Notification === 'undefined') return;
        const fire = () => new Notification(title, { body });
        if (Notification.permission === 'granted') fire();
        else if (Notification.permission !== 'denied') {
          Notification.requestPermission().then(p => {
            if (p === 'granted') fire();
          });
        }
      } catch {
        /* 通知不可用就静默 */
      }
    }

    /* ---------------- Text Processing & Chunking for Speech ---------------- */

    function speakable(rawText) {
      if (!rawText) return '';
      return String(rawText)
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/~~~[\s\S]*?~~~/g, ' ')
        .replace(/`[^`\n]+`/g, ' ')
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, ' ')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/https?:\/\/\S+/gi, ' ')
        .replace(/^\s*\|.*\|\s*$/gm, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/^\s*#{1,6}\s+/gm, '')
        .replace(/^\s*>\s*/gm, '')
        .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '')
        .replace(/(\*\*|__|~~|\*|_)/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function summarizeForSpeech(rawText, maxLen = 140) {
      const clean = speakable(rawText);
      if (clean.length <= maxLen) return clean;
      const sentences = clean.split(/(?<=[。！？!?；;\n])/);
      let acc = '';
      for (const s of sentences) {
        const piece = s.trim();
        if (!piece) continue;
        if ((acc + piece).length <= maxLen) {
          acc += piece;
        } else {
          if (!acc) acc = piece.slice(0, maxLen);
          break;
        }
      }
      return (acc || clean.slice(0, maxLen)).trim();
    }

    function chunkText(rawText, maxChunk = 700) {
      const clean = String(rawText || '').trim();
      if (!clean) return [];
      if (clean.length <= maxChunk) return [clean];
      const parts = clean.split(/(?<=[。！？!?；;\n，,、])/);
      const chunks = [];
      let buf = '';
      for (const part of parts) {
        if (!part) continue;
        if (buf.length + part.length <= maxChunk) {
          buf += part;
        } else {
          if (buf.trim()) chunks.push(buf.trim());
          let rest = part;
          while (rest.length > maxChunk) {
            chunks.push(rest.slice(0, maxChunk).trim());
            rest = rest.slice(maxChunk);
          }
          buf = rest;
        }
      }
      if (buf.trim()) chunks.push(buf.trim());
      return chunks.filter(Boolean);
    }

    /* ---------------- DSH Chat Snapshot Extractors ---------------- */

    function joinTextBlocks(blocks) {
      if (!Array.isArray(blocks)) return '';
      const parts = [];
      for (const block of blocks) {
        if (
          block &&
          (block.kind === 'text' || block.type === 'text') &&
          typeof block.text === 'string' &&
          block.text.trim() !== ''
        ) {
          parts.push(block.text);
        }
      }
      return parts.join('\n\n');
    }

    function extractNodeText(val) {
      if (!val) return '';
      if (typeof val === 'string') return val;
      if (Array.isArray(val)) {
        return val
          .map(extractNodeText)
          .filter(Boolean)
          .join('\n');
      }
      if (typeof val === 'object') {
        const kind = val.type || val.kind || '';
        if (
          kind === 'thinking' ||
          kind === 'reasoning' ||
          kind === 'tool_use' ||
          kind === 'tool_call' ||
          kind === 'tool_result' ||
          kind === 'tool'
        ) {
          return '';
        }
        if (Array.isArray(val.blocks)) {
          const joined = joinTextBlocks(val.blocks);
          if (joined) return joined;
        }
        if (typeof val.text === 'string') return val.text;
        if (typeof val.content === 'string') return val.content;
        if (Array.isArray(val.content)) return extractNodeText(val.content);
        if (Array.isArray(val.parts)) return extractNodeText(val.parts);
        if (val.data && typeof val.data.get !== 'function') return extractNodeText(val.data);
        if (val.message) return extractNodeText(val.message);
      }
      return '';
    }

    function nodesFromSnapshot(snapshot) {
      if (!snapshot || typeof snapshot !== 'object') return [];
      const out = [];
      if (snapshot.nodes instanceof Map) {
        const order = Array.isArray(snapshot.order)
          ? snapshot.order
          : Array.from(snapshot.nodes.keys());
        for (const key of order) {
          const n = snapshot.nodes.get(key);
          if (n) out.push({ key, node: n });
        }
        return out;
      }
      if (Array.isArray(snapshot.messages)) {
        for (const m of snapshot.messages) {
          if (m) out.push({ key: m.id || m.key || m.messageId, node: m });
        }
        return out;
      }
      if (snapshot.chat && typeof snapshot.chat === 'object') {
        return nodesFromSnapshot(snapshot.chat);
      }
      return out;
    }

    function isAssistantNode(node) {
      if (!node || typeof node !== 'object') return false;
      const role = node.kind || node.role || node.type || (node.data && node.data.role);
      return role === 'assistant' || role === 'assistant-step' || role === 'model';
    }

    function isUserNode(node) {
      if (!node || typeof node !== 'object') return false;
      const role = node.kind || node.role || node.type || (node.data && node.data.role);
      return role === 'user' || role === 'human';
    }

    function replyTextOf(snapshot, messageId) {
      try {
        /* 1. DSH 标准 timeline.turns 结构（turn-tail.closing.finalNode / assistant-step） */
        const turns = snapshot && snapshot.timeline ? snapshot.timeline.turns : undefined;
        if (turns && typeof turns.values === 'function') {
          for (const turn of turns.values()) {
            const tail =
              turn && turn.data && typeof turn.data.get === 'function'
                ? turn.data.get('turn-tail')
                : undefined;
            const closing = tail ? tail.closing : undefined;
            if (
              closing &&
              closing.finalNode &&
              (!messageId || closing.finalNode.messageId === messageId)
            ) {
              const text = joinTextBlocks(closing.blocks);
              if (text !== '') return text;
            }
            const steps = turn ? turn.steps : undefined;
            if (Array.isArray(steps)) {
              for (let index = steps.length - 1; index >= 0; index -= 1) {
                const step = steps[index];
                const data =
                  step && step.data && typeof step.data.get === 'function'
                    ? step.data.get('assistant-step')
                    : undefined;
                if (
                  data &&
                  data.finalNode &&
                  (!messageId || data.finalNode.messageId === messageId)
                ) {
                  const text = joinTextBlocks(data.blocks);
                  if (text !== '') return text;
                }
              }
            }
          }
        }
        /* 2. DSH snapshot.nodes Map（assistant-step.data.finalNode） */
        const rawNodes = snapshot ? snapshot.nodes : undefined;
        if (rawNodes && typeof rawNodes.values === 'function') {
          for (const node of rawNodes.values()) {
            const data = node && node.kind === 'assistant-step' ? node.data : undefined;
            if (
              data &&
              data.finalNode &&
              (!messageId || data.finalNode.messageId === messageId)
            ) {
              const text = joinTextBlocks(data.blocks);
              if (text !== '') return text;
            }
          }
        }
        /* 3. 通用节点列表回退 */
        const list = nodesFromSnapshot(snapshot);
        if (!list.length) return '';
        if (messageId) {
          for (const { key, node } of list) {
            const id =
              node.id ||
              node.messageId ||
              node.key ||
              (node.data &&
                ((node.data.finalNode && node.data.finalNode.messageId) ||
                  node.data.id ||
                  node.data.messageId)) ||
              key;
            if (String(id) === String(messageId) || String(key) === String(messageId)) {
              const t = extractNodeText(node);
              if (t && t.trim()) return t.trim();
            }
          }
        }
        for (let i = list.length - 1; i >= 0; i -= 1) {
          if (isAssistantNode(list[i].node)) {
            const t = extractNodeText(list[i].node);
            if (t && t.trim()) return t.trim();
          }
        }
      } catch {
        /* ignore snapshot traversal error */
      }
      return '';
    }

    function latestReplyInfo(snapshot) {
      try {
        /* 1. DSH 标准 timeline.turns + turnOrder 结构（仅在 closing.finalNode.messageId 存在时代表回复已完成） */
        const timeline = snapshot ? snapshot.timeline : undefined;
        const turns = timeline ? timeline.turns : undefined;
        const order = timeline ? timeline.turnOrder : undefined;
        if (turns && Array.isArray(order) && typeof turns.get === 'function') {
          for (let index = order.length - 1; index >= 0; index -= 1) {
            const turn = turns.get(order[index]);
            if (!turn) continue;
            const user = turn.user;
            const userText =
              typeof user === 'string'
                ? user
                : user && typeof user.text === 'string'
                  ? user.text
                  : typeof turn.userText === 'string'
                    ? turn.userText
                    : '';
            const tail =
              turn.data && typeof turn.data.get === 'function'
                ? turn.data.get('turn-tail')
                : undefined;
            const closing = tail ? tail.closing : undefined;
            const id =
              closing && closing.finalNode ? closing.finalNode.messageId : undefined;
            if (typeof id === 'string' && id !== '') {
              const text = joinTextBlocks(closing.blocks).trim();
              if (text !== '') {
                return { id, text, streaming: false, userText: String(userText || '').trim() };
              }
            }
          }
        }
        /* 2. 通用节点列表回退 */
        const list = nodesFromSnapshot(snapshot);
        let lastAssistant = null;
        let lastUserText = '';
        for (const { key, node } of list) {
          if (isUserNode(node)) {
            const ut = extractNodeText(node).trim();
            if (ut) lastUserText = ut;
          } else if (isAssistantNode(node)) {
            const status = node.status || (node.data && node.data.status) || '';
            const streaming =
              Boolean(node.streaming || (node.data && node.data.streaming)) ||
              status === 'streaming' ||
              status === 'running' ||
              status === 'pending' ||
              status === 'in_progress';
            const text = extractNodeText(node).trim();
            const id =
              node.id ||
              node.messageId ||
              node.key ||
              (node.data &&
                ((node.data.finalNode && node.data.finalNode.messageId) ||
                  node.data.id ||
                  node.data.messageId)) ||
              key;
            if (id && text) {
              lastAssistant = { id: String(id), text, streaming, userText: lastUserText };
            }
          }
        }
        return lastAssistant;
      } catch {
        return null;
      }
    }

    function domReplyTextNear(el) {
      if (!el || typeof el.closest !== 'function') return '';
      const row = el.closest(
        '[data-chat-node-key],[data-chat-flow-kind="assistant-step"],[data-message-id],article',
      );
      if (!row) return '';
      const clone = row.cloneNode(true);
      const excluded = clone.querySelectorAll(
        'button,[role="button"],[data-variant="think"],[data-variant="others"],[data-code-block-banner],pre,code,.jbx-act-btn',
      );
      excluded.forEach(n => n.remove());
      return (clone.textContent || '').replace(/\s+/g, ' ').trim();
    }

    /* ---------------- Shared Voice Store & Playback Bus ---------------- */

    function normalizeVoice(v) {
      if (!v || typeof v !== 'object') return null;
      const id = v.id || v.voice_id || '';
      if (!id) return null;
      const visibility = v.visibility || 'public';
      const voiceType = v.voice_type || (visibility === 'private' ? 'personal' : 'default');
      return {
        ...v,
        id,
        voice_id: id,
        name: v.name || id,
        origin: v.origin || 'custom',
        voice_type: voiceType,
        visibility,
        is_favorited: Boolean(v.is_favorited),
        gender: v.gender || '',
        description: v.description || '',
        language_code: v.language_code || 'zh',
        preview_url: v.preview_url || v.previewUrl || '',
      };
    }

    function isPublicVoice(v) {
      if (!v) return true;
      if (v.voice_type === 'personal' || v.visibility === 'private') return false;
      if (v.voice_type === 'default') return true;
      return v.origin === 'public' || v.origin === 'builtin';
    }

    function normalizeStatus(raw, prevVoices = []) {
      if (!raw || typeof raw !== 'object') return null;
      const cfgObj = raw.config && typeof raw.config === 'object' ? raw.config : {};
      const balObj = raw.balance && typeof raw.balance === 'object' ? raw.balance : {};
      const authObj = raw.auth && typeof raw.auth === 'object' ? raw.auth : {};
      const stateObj = raw.state && typeof raw.state === 'object' ? raw.state : {};

      const balanceNum =
        typeof raw.balance === 'number'
          ? raw.balance
          : typeof balObj.balance === 'number'
            ? balObj.balance
            : typeof authObj.balance === 'number'
              ? authObj.balance
              : null;

      const topups = Array.isArray(balObj.topups)
        ? balObj.topups
        : Array.isArray(raw.topups)
          ? raw.topups
          : [];
      const charges = Array.isArray(balObj.charges)
        ? balObj.charges
        : Array.isArray(raw.charges)
          ? raw.charges
          : [];

      const rawVoices = Array.isArray(raw.voices && raw.voices.voices)
        ? raw.voices.voices
        : Array.isArray(raw.voices)
          ? raw.voices
          : prevVoices;
      const voices = rawVoices.map(normalizeVoice).filter(Boolean);

      const emotionPresets =
        Array.isArray(raw.emotionPresets) && raw.emotionPresets.length
          ? raw.emotionPresets
          : DEFAULT_EMOTION_PRESETS;

      const defaultVoiceId =
        cfgObj.defaultVoiceId || cfgObj.voiceId || raw.voiceId || (voices[0] && voices[0].id) || '';
      const matchedVoice = voices.find(v => v.id === defaultVoiceId);
      const defaultVoiceName =
        cfgObj.defaultVoiceName || (matchedVoice && matchedVoice.name) || '';

      const configured = Boolean(cfgObj.hasApiKey ?? raw.configured);
      const apiKeyMasked =
        cfgObj.apiKeyMasked || (raw.keyTail ? 'brz_****' + raw.keyTail : '');

      const history = Array.isArray(raw.history)
        ? raw.history
        : Array.isArray(raw.recentTts)
          ? raw.recentTts
          : Array.isArray(stateObj.ttsHistory)
            ? stateObj.ttsHistory
            : [];

      const dailyClaim =
        raw.dailyClaim || authObj.dailyClaim || balObj.dailyClaim || null;

      return {
        ...raw,
        configured,
        apiKeyMasked,
        keyTail: raw.keyTail || (apiKeyMasked ? apiKeyMasked.slice(-4) : null),
        balanceNum,
        millicredits: balObj.millicredits ?? raw.millicredits ?? null,
        topups,
        charges,
        voices,
        emotionPresets,
        history,
        recentTts: history,
        dailyClaim,
        voiceId: defaultVoiceId,
        autoCheckin:
          typeof cfgObj.autoCheckin === 'boolean'
            ? cfgObj.autoCheckin
            : typeof raw.autoCheckin === 'boolean'
              ? raw.autoCheckin
              : true,
        cookieSyncAt:
          raw.cookieSyncAt ||
          authObj.cookieSyncAt ||
          authObj.exportedAt ||
          stateObj.lastCookieSync ||
          null,
        authExpiresAt:
          raw.authExpiresAt || authObj.authExpiresAt || authObj.expiresAt || null,
        authExported: Boolean(
          raw.authExported ?? authObj.hasCookies ?? (authObj.cookieCount > 0),
        ),
        cookieCount: raw.cookieCount ?? authObj.cookieCount ?? 0,
        lastCheckin: raw.lastCheckin || stateObj.lastCheckin || null,
        lastCheckinResult: raw.lastCheckinResult || stateObj.lastCheckinResult || null,
        lastError: raw.lastError || stateObj.lastError || null,
        config: {
          hasApiKey: configured,
          apiKeyMasked,
          defaultVoiceId,
          defaultVoiceName,
          defaultInstruction:
            cfgObj.defaultInstruction ??
            lsGet('juzi.breeze.defaultInstruction', '自然亲切，像平时面对面聊天一样轻松自然'),
          emotionPreset:
            cfgObj.emotionPreset || lsGet('juzi.breeze.emotionPreset', 'natural'),
          speed:
            typeof cfgObj.speed === 'number'
              ? cfgObj.speed
              : Number(lsGet('juzi.breeze.speed', 1.0)) || 1.0,
          autoRead:
            typeof cfgObj.autoRead === 'boolean'
              ? cfgObj.autoRead
              : Boolean(lsGet('juzi.breeze.autoRead', false)),
          readMode:
            cfgObj.readMode === 'full' || cfgObj.readMode === 'summary'
              ? cfgObj.readMode
              : lsGet('juzi.breeze.readMode', 'summary'),
          companionEnabled:
            typeof cfgObj.companionEnabled === 'boolean'
              ? cfgObj.companionEnabled
              : Boolean(lsGet('juzi.breeze.companionEnabled', true)),
          mealReminder:
            typeof cfgObj.mealReminder === 'boolean'
              ? cfgObj.mealReminder
              : Boolean(lsGet('juzi.breeze.mealReminder', true)),
          autoCheckin:
            typeof cfgObj.autoCheckin === 'boolean'
              ? cfgObj.autoCheckin
              : typeof raw.autoCheckin === 'boolean'
                ? raw.autoCheckin
                : true,
        },
      };
    }

    const voiceStore = (() => {
      const listeners = new Set();
      const preferenceKeys = [
        'defaultVoiceId', 'defaultVoiceName', 'defaultInstruction', 'emotionPreset',
        'speed', 'autoRead', 'readMode', 'companionEnabled', 'mealReminder', 'autoCheckin',
      ];
      let saveQueue = Promise.resolve();
      let configRevision = 0;
      const cachedRaw = lsGet('juzi.breeze.statusCache', null);
      const cachedNorm = cachedRaw ? normalizeStatus(cachedRaw, []) : null;
      let snapshot = {
        status: cachedNorm,
        voices: cachedNorm && Array.isArray(cachedNorm.voices) ? cachedNorm.voices : [],
        emotionPresets:
          cachedNorm && Array.isArray(cachedNorm.emotionPresets)
            ? cachedNorm.emotionPresets
            : DEFAULT_EMOTION_PRESETS,
        config:
          cachedNorm && cachedNorm.config
            ? cachedNorm.config
            : {
                hasApiKey: false,
                apiKeyMasked: '',
                defaultVoiceId: lsGet('juzi.breeze.defaultVoiceId', ''),
                defaultVoiceName: lsGet('juzi.breeze.defaultVoiceName', ''),
                defaultInstruction: lsGet(
                  'juzi.breeze.defaultInstruction',
                  '自然亲切，像平时面对面聊天一样轻松自然',
                ),
                emotionPreset: lsGet('juzi.breeze.emotionPreset', 'natural'),
                speed: Number(lsGet('juzi.breeze.speed', 1.0)) || 1.0,
                autoRead: Boolean(lsGet('juzi.breeze.autoRead', false)),
                readMode: lsGet('juzi.breeze.readMode', 'summary'),
                companionEnabled: Boolean(lsGet('juzi.breeze.companionEnabled', true)),
                mealReminder: Boolean(lsGet('juzi.breeze.mealReminder', true)),
                autoCheckin: true,
              },
      };

      const emit = () => {
        for (const fn of listeners) fn();
      };

      async function refresh(force = false) {
        const revision = configRevision;
        const raw = await api('status', force ? { force: '1' } : {});
        const norm = normalizeStatus(raw, snapshot.voices);
        let voices = norm.voices;
        if (!voices.length && norm.configured) {
          try {
            const vRes = await api('voices', { lang: 'all' });
            const list = Array.isArray(vRes && vRes.voices)
              ? vRes.voices
              : Array.isArray(vRes)
                ? vRes
                : [];
            voices = list.map(normalizeVoice).filter(Boolean);
            norm.voices = voices;
          } catch {
            /* ignore voices fallback error */
          }
        }
        if (revision !== configRevision) {
          for (const key of preferenceKeys) norm.config[key] = snapshot.config[key];
          norm.voiceId = norm.config.defaultVoiceId;
          norm.autoCheckin = norm.config.autoCheckin;
        }
        lsSet('juzi.breeze.statusCache', norm);
        snapshot = {
          status: norm,
          voices,
          emotionPresets: norm.emotionPresets,
          config: norm.config,
        };
        emit();
        return norm;
      }

      function updateConfig(patch) {
        const save = saveQueue.then(async () => {
          const payload = { ...patch };
          if (patch.defaultVoiceId) {
            payload.voiceId = patch.defaultVoiceId;
            const voice = snapshot.voices.find(v => v.id === patch.defaultVoiceId);
            if (!payload.defaultVoiceName && voice) payload.defaultVoiceName = voice.name;
          }
          let saved;
          try {
            saved = await api('config', payload, true);
          } catch (error) {
            if (error.status !== 404 && error.status !== 405) throw error;
            saved = await api('settings', payload, true);
          }
          const nextConfig = { ...snapshot.config };
          for (const key of preferenceKeys) {
            if (payload[key] === undefined) continue;
            nextConfig[key] = saved?.config?.[key] ?? saved?.[key] ?? payload[key];
            if (key !== 'autoCheckin') lsSet('juzi.breeze.' + key, nextConfig[key]);
          }
          configRevision++;
          const status = snapshot.status
            ? { ...snapshot.status, voiceId: nextConfig.defaultVoiceId, autoCheckin: nextConfig.autoCheckin, config: nextConfig }
            : null;
          if (status) lsSet('juzi.breeze.statusCache', status);
          snapshot = { ...snapshot, config: nextConfig, status };
          emit();
        });
        saveQueue = save.catch(() => {});
        return save;
      }

      return {
        getSnapshot: () => snapshot,
        subscribe: fn => {
          listeners.add(fn);
          return () => listeners.delete(fn);
        },
        refresh,
        updateConfig,
      };
    })();

    function useVoiceStore() {
      return React.useSyncExternalStore(voiceStore.subscribe, voiceStore.getSnapshot);
    }

    const player = (() => {
      const listeners = new Set();
      let audioEl = null;
      let runToken = 0;
      let currentAbort = null;
      let lastToolClipAt = 0;
      let state = {
        status: 'idle',
        targetId: null,
        label: '',
        activeClip: null,
        error: null,
      };

      function getAudio() {
        if (!audioEl && typeof Audio !== 'undefined') {
          audioEl = new Audio();
          audioEl.preload = 'auto';
        }
        return audioEl;
      }

      function setState(patch) {
        state = { ...state, ...patch };
        for (const fn of listeners) fn();
      }

      function stop() {
        runToken += 1;
        if (currentAbort) {
          try {
            currentAbort.abort();
          } catch {}
          currentAbort = null;
        }
        const a = getAudio();
        if (a) {
          a.onended = null;
          a.onerror = null;
          try {
            a.pause();
            a.removeAttribute('src');
            a.load();
          } catch {}
        }
        if (state.status !== 'idle' || state.targetId !== null || state.error !== null) {
          setState({ status: 'idle', targetId: null, label: '', error: null });
        }
      }

      function pause() {
        if (state.status !== 'playing') return;
        const a = getAudio();
        if (a) {
          try {
            a.pause();
          } catch {}
        }
        setState({ status: 'paused' });
      }

      function resume() {
        if (state.status !== 'paused') return;
        const a = getAudio();
        if (!a) {
          stop();
          return;
        }
        const token = runToken;
        setState({ status: 'playing', error: null });
        Promise.resolve(a.play()).catch(err => {
          if (token === runToken) {
            setState({
              status: 'idle',
              targetId: null,
              label: '',
              error: (err && err.message) || '音频恢复播放失败',
            });
          }
        });
      }

      function togglePause() {
        if (state.status === 'playing') pause();
        else if (state.status === 'paused') resume();
      }

      function clearError() {
        if (state.error) setState({ error: null });
      }

      function playElementUrl(url, fallbackUrl, token) {
        return new Promise((resolve, reject) => {
          const a = getAudio();
          if (!a || token !== runToken) return resolve(false);
          let triedFallback = false;
          const cleanup = () => {
            a.onended = null;
            a.onerror = null;
          };
          a.onended = () => {
            cleanup();
            resolve(true);
          };
          a.onerror = () => {
            if (token !== runToken) {
              cleanup();
              return resolve(false);
            }
            if (!triedFallback && fallbackUrl && fallbackUrl !== url) {
              triedFallback = true;
              a.src = fallbackUrl;
              a.play().catch(err => {
                cleanup();
                if (token !== runToken) return resolve(false);
                reject(err);
              });
              return;
            }
            cleanup();
            reject(Error('音频播放失败'));
          };
          a.src = url;
          a.play().catch(err => {
            if (token !== runToken) {
              cleanup();
              return resolve(false);
            }
            if (!triedFallback && fallbackUrl && fallbackUrl !== url) {
              triedFallback = true;
              a.src = fallbackUrl;
              a.play().catch(err2 => {
                cleanup();
                if (token !== runToken) return resolve(false);
                reject(err2);
              });
              return;
            }
            cleanup();
            reject(err);
          });
        });
      }

      async function playUrl(url, meta = {}) {
        stop();
        const token = ++runToken;
        const playSrc = url.includes('?') ? `${url}&t=${Date.now()}` : `${url}?t=${Date.now()}`;
        const clip = {
          file: meta.file || '',
          url: playSrc,
          rawUrl: url,
          bytes: meta.bytes || 0,
          durationSeconds: meta.durationSeconds,
          text: meta.text || meta.label || '',
        };
        setState({
          status: 'playing',
          targetId: meta.targetId || url,
          label: meta.label || meta.text || '正在播放语音',
          activeClip: clip,
          error: null,
        });
        try {
          const finished = await playElementUrl(playSrc, meta.fallbackUrl, token);
          if (token === runToken) {
            setState({ status: 'idle', targetId: null, label: '' });
            if (finished && typeof meta.onComplete === 'function') meta.onComplete();
          }
          return clip;
        } catch (e) {
          if (token === runToken) {
            setState({ status: 'idle', targetId: null, label: '', error: e.message });
          }
          throw e;
        }
      }

      async function speakText(rawText, options = {}) {
        const cfg = voiceStore.getSnapshot().config;
        const mode = options.mode || cfg.readMode || 'summary';
        const prepared = options.raw
          ? String(rawText || '').trim()
          : mode === 'summary'
            ? summarizeForSpeech(rawText, 140)
            : speakable(rawText);
        const chunks = options.raw ? [prepared].filter(Boolean) : chunkText(prepared, 700);
        if (!chunks.length) throw Error('没有可朗读的文本内容');

        stop();
        const token = ++runToken;
        const abort = new AbortController();
        currentAbort = abort;
        const targetId = options.targetId || 'tts:' + Date.now();
        const voiceId = options.voiceId || cfg.defaultVoiceId;
        const instruction =
          options.instruction !== undefined ? options.instruction : cfg.defaultInstruction;
        const emotion = options.emotion || cfg.emotionPreset || 'natural';
        const speed = typeof options.speed === 'number' ? options.speed : cfg.speed || 1.0;

        setState({
          status: 'loading',
          targetId,
          label: chunks[0].slice(0, 36),
          error: null,
        });

        const requestChunk = textChunk =>
          api(
            'tts',
            { text: textChunk, voiceId, instruction, emotion, speed },
            true,
            abort.signal,
          );

        let lastClip = null;
        try {
          let nextPromise = requestChunk(chunks[0]);
          for (let i = 0; i < chunks.length; i += 1) {
            if (token !== runToken) return null;
            const res = await nextPromise;
            if (token !== runToken) return null;

            if (i + 1 < chunks.length) {
              nextPromise = requestChunk(chunks[i + 1]);
              nextPromise.catch(() => {});
            }

            const basePlayUrl = audioUrlOf(res.url || res.file);
            const playSrc =
              basePlayUrl + (basePlayUrl.includes('?') ? '&' : '?') + 't=' + Date.now();
            lastClip = {
              file: res.file,
              url: playSrc,
              rawUrl: basePlayUrl,
              bytes: res.bytes,
              durationSeconds: res.durationSeconds,
              text: chunks[i],
              voiceId: res.voiceId || voiceId,
            };
            setState({
              status: 'playing',
              targetId,
              label: chunks[i].slice(0, 36),
              activeClip: lastClip,
              error: null,
            });
            await playElementUrl(playSrc, null, token);
          }
          if (token === runToken) {
            setState({ status: 'idle', targetId: null, label: '' });
            if (typeof options.onComplete === 'function') options.onComplete(lastClip);
          }
          return lastClip;
        } catch (e) {
          if (token === runToken) {
            setState({ status: 'idle', targetId: null, label: '', error: e.message });
          }
          throw e;
        }
      }

      async function toggleReply(messageId, rawText, options = {}) {
        const key = messageId || 'reply-latest';
        if (
          state.targetId === key &&
          (state.status === 'playing' || state.status === 'loading' || state.status === 'paused')
        ) {
          stop();
          return;
        }
        try {
          const pending = await api('clip_take');
          const clip = (pending && pending.clip) || pending;
          if (clip && (clip.url || clip.file)) {
            lastToolClipAt = Date.now();
            await playUrl(audioUrlOf(clip.url || clip.file), {
              targetId: key,
              file: clip.file,
              text: clip.text || '大肥鱼语音',
              label: clip.text || '大肥鱼语音',
            });
            return;
          }
        } catch {
          /* clip_take optional */
        }
        if (!rawText || !rawText.trim()) return;
        await speakText(rawText, { ...options, targetId: key }).catch(() => {});
      }

      return {
        getSnapshot: () => state,
        subscribe: fn => {
          listeners.add(fn);
          return () => listeners.delete(fn);
        },
        stop,
        pause,
        resume,
        togglePause,
        clearError,
        playUrl,
        speakText,
        toggleReply,
        setActiveClip: clip => setState({ activeClip: clip }),
        markToolClipPlayed: () => {
          lastToolClipAt = Date.now();
        },
        getLastToolClipAt: () => lastToolClipAt,
      };
    })();

    function usePlayer() {
      return React.useSyncExternalStore(player.subscribe, player.getSnapshot);
    }

    /* ---------------- Package D: Companion & Meal Triggers ---------------- */

    function maybeMeal() {
      const { mealReminder } = voiceStore.getSnapshot().config;
      if (!mealReminder) return;
      const now = new Date();
      const hour = now.getHours();
      const min = now.getMinutes();
      let meal = null;
      if (hour === 12 && min >= 0 && min <= 15) meal = 'lunch';
      else if (hour === 18 && min >= 0 && min <= 15) meal = 'dinner';
      if (!meal) return;

      const dayKey = `juzi.breeze.meal.${fmtDate(now)}.${meal}`;
      if (lsGet(dayKey, null)) return;
      lsSet(dayKey, Date.now());
      api('meal', { meal }, true)
        .then(res => {
          if (res && (res.url || res.file) && player.getSnapshot().status === 'idle') {
            player
              .playUrl(audioUrlOf(res.url || res.file), {
                targetId: 'meal:' + meal,
                file: res.file,
                text: res.text || '按时干饭提醒',
              })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }

    function maybeCompanion(userText = '', assistantText = '') {
      const { companionEnabled } = voiceStore.getSnapshot().config;
      if (!companionEnabled) return;
      const nowMs = Date.now();
      const lastAt = Number(lsGet('juzi.breeze.companionLastAt', 0)) || 0;
      if (nowMs - lastAt < 5 * 60 * 1000) return;

      const hour = new Date().getHours();
      const lateNight = hour >= 23 || hour < 5;
      const distressed = FRUSTRATION_RE.test(String(userText || ''));
      if (!distressed && !lateNight) return;

      lsSet('juzi.breeze.companionLastAt', nowMs);
      const mood = distressed ? 'comfort' : 'late_night';
      api(
        'companion',
        {
          text: String(userText || '').slice(0, 300),
          dialogue: String(assistantText || '').slice(0, 300),
          mood,
          lateNight,
        },
        true,
      )
        .then(res => {
          if (res && (res.url || res.file) && player.getSnapshot().status === 'idle') {
            player
              .playUrl(audioUrlOf(res.url || res.file), {
                targetId: 'companion:' + nowMs,
                file: res.file,
                text: res.text || '大肥鱼贴心陪伴',
              })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }

    /* ---------------- Background Notifier & Icons ---------------- */

    function Notifier() {
      const last = React.useRef(null);
      React.useEffect(() => {
        let disposed = false;
        const tick = async () => {
          try {
            const data = await api('pulse');
            if (disposed) return;
            const prev = last.current;
            last.current = data;
            if (!prev) return;
            if (data.lastCheckin && data.lastCheckin !== prev.lastCheckin) {
              const amount =
                data.dailyClaim && data.dailyClaim.amount
                  ? ' +' + data.dailyClaim.amount
                  : '';
              notify(
                '大肥鱼 · 积分到账',
                '今日签到' + amount + '，当前余额 ' + (data.balance ?? '—'),
              );
            }
            if (
              data.authExpiresAt &&
              (!prev.authExpiresAt || data.authExpiresAt !== prev.authExpiresAt)
            ) {
              const days = daysUntil(data.authExpiresAt);
              if (days !== null && days <= 3 && days >= 0) {
                notify(
                  '大肥鱼 · 登录态将过期',
                  '剩余约 ' +
                    days +
                    ' 天，请在 Chrome 重新登录 Breeze（扩展会自动同步 Cookie）。',
                );
              }
            }
          } catch {
            /* 轮询失败忽略 */
          }
        };
        try {
          if (
            typeof Notification !== 'undefined' &&
            Notification.permission === 'default'
          ) {
            Notification.requestPermission().catch(() => {});
          }
        } catch {}
        const timer = setInterval(tick, 10 * 60 * 1000);
        const clipTimer = setInterval(async () => {
          maybeMeal();
          if (player.getSnapshot().status !== 'idle') return;
          try {
            const res = await api('clip_take');
            const clip = (res && res.clip) || res;
            if (clip && (clip.url || clip.file)) {
              player.markToolClipPlayed();
              await player.playUrl(audioUrlOf(clip.url || clip.file), {
                targetId: 'clip:' + (clip.clipId || clip.file || Date.now()),
                file: clip.file,
                text: clip.text || '大肥鱼语音',
                label: clip.text || '大肥鱼语音',
              });
            }
          } catch {
            /* ignore clip_take polling errors */
          }
        }, 2500);
        tick();
        return () => {
          disposed = true;
          clearInterval(timer);
          clearInterval(clipTimer);
        };
      }, []);
      return null;
    }

    function Icon({ size = 18, active = false } = {}) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: active ? 'color-mix(in srgb, currentColor 14%, transparent)' : 'none',
          stroke: 'currentColor',
          strokeWidth: active ? 1.9 : 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'data-active': active ? 'true' : undefined,
          'aria-hidden': true,
        },
        h('path', {
          d: 'M12 3c4.4 0 8 3.4 8 7.6 0 4.6-3.9 8.4-8.6 8.4-1.3 0-2.5-.3-3.6-.8L4 20l1.5-3.7C4.6 15 4 13.4 4 11.6 4 7.4 7.6 3 12 3Z',
        }),
        h('circle', { cx: 9.4, cy: 10.2, r: 1, fill: active ? 'currentColor' : 'none' }),
        h('path', { d: 'M13 14.4c1.2.9 2.6.9 3.8 0' }),
      );
    }

    function SpeakerIcon({ size = 14 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('polygon', { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' }),
        h('path', { d: 'M15.54 8.46a5 5 0 0 1 0 7.07' }),
        h('path', { d: 'M19.07 4.93a10 10 0 0 1 0 14.14' }),
      );
    }

    /* ---------------- Plugin Apply ---------------- */

    function apply(ctx) {
      ctx.effect(() => {
        const style = document.createElement('style');
        style.dataset.jbx = 'styles';
        style.textContent = css;
        document.head.appendChild(style);
        return () => style.remove();
      });

      function switchToBreezeView() {
        try {
          const layout =
            ctx.layout || (typeof ctx.get === 'function' ? ctx.get('layout') : null);
          if (layout && typeof layout.openPanel === 'function') {
            layout.openPanel(ID);
            return;
          }
          if (layout && typeof layout.selectPanel === 'function') {
            layout.selectPanel(ID);
            return;
          }
          if (layout && typeof layout.switchView === 'function') {
            layout.switchView(ID);
          }
        } catch {
          /* ignore layout navigation error */
        }
      }

      function resolveVoiceLabel(voices, cfg) {
        const matched = voices.find(v => v.id === cfg.defaultVoiceId);
        return (
          (matched && matched.name) ||
          cfg.defaultVoiceName ||
          cfg.defaultVoiceId ||
          '默认音色'
        );
      }

      function pickQuickVoices(voices, defaultVoiceId, limit = 4) {
        if (!Array.isArray(voices) || !voices.length) return [];
        const picked = [];
        const seen = new Set();
        const push = v => {
          if (!v || !v.id || seen.has(v.id) || picked.length >= limit) return;
          seen.add(v.id);
          picked.push(v);
        };
        push(voices.find(v => v.id === defaultVoiceId));
        voices.filter(v => !isPublicVoice(v)).forEach(push);
        voices.forEach(push);
        return picked;
      }

      function describeApiBadge(data) {
        if (!data) return { text: 'API 读取中…', tone: 'muted' };
        if (data.error) return { text: 'API 异常', tone: 'bad' };
        if (data.configured) {
          return {
            text: `API 已连接${data.apiKeyMasked ? ' · ' + data.apiKeyMasked : ''}`,
            tone: 'ok',
          };
        }
        return { text: '未配置 API Key', tone: 'warn' };
      }

      function describeCookieBadge(data) {
        if (!data) return { text: 'Cookie 读取中…', tone: 'muted' };
        const expDays = daysUntil(data.authExpiresAt);
        if (expDays !== null && expDays < 0) {
          return { text: 'Cookie 已过期', tone: 'bad' };
        }
        if (expDays !== null && expDays <= 3) {
          return { text: `Cookie 剩 ${expDays} 天`, tone: 'warn' };
        }
        if (data.cookieSyncAt) {
          return { text: 'Cookie 已同步 ' + fmtReset(data.cookieSyncAt), tone: 'ok' };
        }
        if (data.authExported) {
          return { text: `Cookie 已就绪 (${data.cookieCount || 0})`, tone: 'ok' };
        }
        return { text: 'Cookie 未同步', tone: 'muted' };
      }

      function describeCheckinBadge(data) {
        if (!data) return { text: '今日签到未知', tone: 'muted' };
        if (data.dailyClaim) {
          if (data.dailyClaim.claimedToday) {
            return { text: '今日已签到', tone: 'ok' };
          }
          if (data.dailyClaim.available) {
            const amt = data.dailyClaim.amount ? ` +${data.dailyClaim.amount}` : '';
            return { text: `今日可签到${amt}`, tone: 'ok' };
          }
          return { text: '今日暂不可领', tone: 'muted' };
        }
        if (data.cookieError) return { text: '签到需更新 Cookie', tone: 'warn' };
        return { text: '今日签到未知', tone: 'muted' };
      }

      /* -------- Package A1: Per-Reply Action Button & Auto-Read Watcher -------- */
      let globalSeenReplyId = null;
      let globalAutoReadInit = false;

      function AssistantReadAction(props) {
        const btnRef = React.useRef(null);
        const pState = usePlayer();
        const store = useVoiceStore();
        const cfg = store.config;
        const messageId = (props && props.messageId) || '';

        let replyText = '';
        let latestReply = null;
        try {
          if (props && typeof props.useChat === 'function') {
            replyText = props.useChat(s => replyTextOf(s, messageId)) || '';
            latestReply = props.useChat(
              s => latestReplyInfo(s),
              (a, b) =>
                a === b ||
                Boolean(
                  a &&
                    b &&
                    a.id === b.id &&
                    a.streaming === b.streaming &&
                    a.text === b.text,
                ),
            );
          }
        } catch {
          replyText = '';
          latestReply = null;
        }

        React.useEffect(() => {
          if (!latestReply || latestReply.streaming) return;
          if (!globalAutoReadInit) {
            globalAutoReadInit = true;
            globalSeenReplyId = latestReply.id;
            return;
          }
          if (latestReply.id === globalSeenReplyId) return;
          globalSeenReplyId = latestReply.id;

          if (!cfg.autoRead) {
            maybeCompanion(latestReply.userText, latestReply.text);
            return;
          }
          if (Date.now() - player.getLastToolClipAt() < 4000) return;

          player
            .speakText(latestReply.text, {
              targetId: latestReply.id,
              onComplete: () => maybeCompanion(latestReply.userText, latestReply.text),
            })
            .catch(() => {});
        }, [
          latestReply && latestReply.id,
          latestReply && latestReply.streaming,
          cfg.autoRead,
        ]);

        const key = messageId || 'reply-latest';
        const isCurrent = pState.targetId === key;
        const isLoading = isCurrent && pState.status === 'loading';
        const isPlaying = isCurrent && (pState.status === 'playing' || pState.status === 'paused');
        const label = isLoading ? '合成中...' : isPlaying ? '停止朗读' : '大肥鱼朗读';

        const onClick = e => {
          e.stopPropagation();
          const finalText = replyText || domReplyTextNear(btnRef.current);
          player.toggleReply(key, finalText, {
            onComplete: () => maybeCompanion('', finalText),
          });
        };

        return h(
          'button',
          {
            ref: btnRef,
            type: 'button',
            className: 'jbx-act-btn',
            'data-active': isLoading || isPlaying || undefined,
            title: label,
            'aria-label': label,
            onClick,
          },
          h(SpeakerIcon, { size: 13 }),
          h('span', null, label),
        );
      }

      function chipAttrs(tone) {
        return {
          'data-ok': tone === 'ok' || undefined,
          'data-warn': tone === 'warn' || undefined,
          'data-bad': tone === 'bad' || undefined,
        };
      }

      function playerStatusLabel(status, autoRead) {
        if (status === 'loading') return '合成中';
        if (status === 'playing') return '朗读中';
        if (status === 'paused') return '已暂停';
        return autoRead ? '自动朗读开' : '待机';
      }

      function renderQuickVoicePicker(voices, cfg, onSelectVoice) {
        const quickVoices = pickQuickVoices(voices, cfg.defaultVoiceId, 4);
        const voiceLabel = resolveVoiceLabel(voices, cfg);
        return h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
          h('span', { className: 'jbx-pop-label' }, '常用音色'),
          quickVoices.length
            ? h(
                'div',
                { className: 'jbx-pop-voices' },
                ...quickVoices.map(v =>
                  h(
                    'button',
                    {
                      key: v.id,
                      type: 'button',
                      className: 'jbx-dock-pill',
                      'data-on': v.id === cfg.defaultVoiceId,
                      onClick: () => onSelectVoice(v.id),
                    },
                    v.name || v.id,
                  ),
                ),
              )
            : h('span', { className: 'jbx-muted' }, voiceLabel),
          voices.length > 4
            ? h(
                'select',
                {
                  className: 'jbx-pop-select',
                  'aria-label': '切换默认音色',
                  value: cfg.defaultVoiceId || '',
                  onChange: e => onSelectVoice(e.target.value),
                },
                ...voices.map(v => h('option', { key: v.id, value: v.id }, v.name || v.id)),
              )
            : null,
        );
      }

      function renderVoicePopover({
        voices,
        cfg,
        isActive,
        hasError,
        statusText,
        configError,
        saveConfig,
        onSelectVoice,
        onOpenStudio,
      }) {
        const stopAction = isActive
          ? h(
              'button',
              {
                type: 'button',
                className: 'jbx-pop-action',
                'data-danger': true,
                onClick: () => player.stop(),
              },
              '停止播放',
            )
          : null;

        return h(
          'div',
          {
            className: 'jbx-popover',
            role: 'dialog',
            'aria-label': '大肥鱼语音快捷控制',
            'data-window-drag-exclude': 'true',
            onClick: e => e.stopPropagation(),
          },
          h(
            'div',
            { className: 'jbx-pop-head' },
            h('span', null, '大肥鱼语音'),
            h(
              'span',
              {
                className: 'jbx-chip',
                'data-ok': Boolean(isActive || cfg.autoRead) || undefined,
                'data-bad': Boolean(hasError && !isActive) || undefined,
              },
              statusText,
            ),
          ),
          configError ? h('div', { className: 'jbx-cfg-note', 'data-error': true, role: 'alert' }, configError) : null,
          h(
            'div',
            { className: 'jbx-pop-row' },
            h('span', { className: 'jbx-pop-label' }, '自动朗读'),
            h(
              'button',
              {
                type: 'button',
                className: 'jbx-dock-pill',
                'data-on': Boolean(cfg.autoRead),
                onClick: () => saveConfig({ autoRead: !cfg.autoRead }),
              },
              cfg.autoRead ? '已开启' : '已关闭',
            ),
          ),
          h(
            'div',
            { className: 'jbx-pop-row' },
            h('span', { className: 'jbx-pop-label' }, '朗读模式'),
            h(
              'div',
              { className: 'jbx-pop-seg' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'jbx-dock-pill',
                  'data-on': cfg.readMode !== 'full',
                  onClick: () => saveConfig({ readMode: 'summary' }),
                },
                '概要',
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'jbx-dock-pill',
                  'data-on': cfg.readMode === 'full',
                  onClick: () => saveConfig({ readMode: 'full' }),
                },
                '全文',
              ),
            ),
          ),
          renderQuickVoicePicker(voices, cfg, onSelectVoice),
          h(
            'div',
            { className: 'jbx-pop-foot' },
            stopAction,
            h(
              'button',
              {
                type: 'button',
                className: 'jbx-pop-action',
                onClick: onOpenStudio,
              },
              '打开完整语音工作台',
            ),
          ),
        );
      }

      /* -------- Package A2: Composer Right Trigger & Zero-Idle Playback Dock -------- */
      function ComposerVoiceTrigger() {
        const store = useVoiceStore();
        const pState = usePlayer();
        const cfg = store.config;
        const [open, setOpen] = React.useState(false);
        const [configError, setConfigError] = React.useState(null);
        const wrapRef = React.useRef(null);
        const latestSave = React.useRef(0);

        React.useEffect(() => {
          if (!store.status) {
            voiceStore.refresh().catch(() => {});
          }
        }, []);

        React.useEffect(() => {
          if (!open || typeof document === 'undefined') return undefined;
          const onPointerDown = e => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) {
              setOpen(false);
            }
          };
          const onKeyDown = e => {
            if (e.key === 'Escape') setOpen(false);
          };
          document.addEventListener('mousedown', onPointerDown);
          document.addEventListener('keydown', onKeyDown);
          return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
          };
        }, [open]);

        const isActive = pState.status !== 'idle';
        const hasError = Boolean(pState.error);
        const showDot = Boolean(cfg.autoRead || isActive || hasError);
        const voiceLabel = resolveVoiceLabel(store.voices, cfg);
        const statusText = playerStatusLabel(pState.status, cfg.autoRead);

        const saveConfig = async patch => {
          const attempt = ++latestSave.current;
          setConfigError(null);
          try {
            await voiceStore.updateConfig(patch);
          } catch (error) {
            if (attempt === latestSave.current) setConfigError(error.message);
          }
        };
        const selectVoice = voiceId => {
          const found = store.voices.find(v => v.id === voiceId);
          return saveConfig({
            defaultVoiceId: voiceId,
            defaultVoiceName: (found && found.name) || '',
          });
        };

        const dotEl = showDot
          ? h('span', {
              className: 'jbx-trigger-dot',
              'data-playing': isActive || undefined,
              'data-error': hasError && !isActive ? 'true' : undefined,
              'aria-hidden': true,
            })
          : null;

        const popoverEl = open
          ? renderVoicePopover({
              voices: store.voices,
              cfg,
              isActive,
              hasError,
              statusText,
              configError,
              saveConfig,
              onSelectVoice: selectVoice,
              onOpenStudio: () => {
                setOpen(false);
                switchToBreezeView();
              },
            })
          : null;

        return h(
          'div',
          {
            ref: wrapRef,
            className: 'jbx-trigger-wrap',
            'data-window-drag-exclude': 'true',
          },
          h(
            'button',
            {
              type: 'button',
              className: 'jbx-trigger-btn',
              'data-active': Boolean(cfg.autoRead || isActive) || undefined,
              'data-open': open || undefined,
              'data-window-drag-exclude': 'true',
              'aria-label': '大肥鱼语音控制',
              'aria-expanded': open,
              title: `大肥鱼语音 · ${voiceLabel}${cfg.autoRead ? '（自动朗读开）' : ''}`,
              onClick: e => {
                e.stopPropagation();
                setOpen(prev => !prev);
              },
            },
            h(SpeakerIcon, { size: 15 }),
            dotEl,
          ),
          popoverEl,
        );
      }

      function ComposerVoiceBar() {
        const store = useVoiceStore();
        const pState = usePlayer();
        const cfg = store.config;

        const isLoading = pState.status === 'loading';
        const isPlaying = pState.status === 'playing';
        const isPaused = pState.status === 'paused';
        const hasError = Boolean(pState.error);
        const isActive = isLoading || isPlaying || isPaused;

        if (!isActive && !hasError) {
          return null;
        }

        const voiceLabel = resolveVoiceLabel(store.voices, cfg);
        const statusPrefix = isLoading
          ? '合成中'
          : isPaused
            ? '已暂停'
            : isPlaying
              ? '正在朗读'
              : '语音异常';
        const summaryText = !isActive && hasError ? String(pState.error) : pState.label || voiceLabel;

        return h(
          'div',
          {
            className: 'jbx-dock',
            'data-error': hasError && !isActive ? 'true' : undefined,
            'data-state': isActive ? pState.status : 'error',
            'aria-label': '大肥鱼语音播报状态栏',
          },
          h(
            'div',
            { className: 'jbx-dock-status' },
            h(
              'button',
              {
                type: 'button',
                className: 'jbx-dock-badge',
                onClick: switchToBreezeView,
                title: '打开大肥鱼语音与账户工作台',
              },
              h(SpeakerIcon, { size: 12 }),
              statusPrefix,
            ),
            h('span', { className: 'jbx-dock-text', title: summaryText }, summaryText),
          ),
          isPlaying || isPaused
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'jbx-dock-pill',
                  'data-on': isPaused,
                  onClick: () => player.togglePause(),
                  title: isPaused ? '继续朗读' : '暂停朗读',
                },
                isPaused ? '继续' : '暂停',
              )
            : null,
          isActive
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'jbx-dock-playing',
                  onClick: () => player.stop(),
                  title: '点击立即停止朗读',
                },
                '停止',
              )
            : h(
                'button',
                {
                  type: 'button',
                  className: 'jbx-dock-pill',
                  onClick: () => player.clearError(),
                  title: '关闭提示',
                },
                '关闭',
              ),
        );
      }

      function renderBundleVoiceSelect(voices, cfg, onPatch) {
        const hasCurrent = !cfg.defaultVoiceId || voices.some(v => v.id === cfg.defaultVoiceId);
        const options = [];
        if (!hasCurrent) {
          options.push(
            h(
              'option',
              { key: '__current__', value: cfg.defaultVoiceId },
              cfg.defaultVoiceName || cfg.defaultVoiceId,
            ),
          );
        }
        if (!voices.length && !cfg.defaultVoiceId) {
          options.push(
            h('option', { key: '__empty__', value: '' }, '暂无可用音色（请先在工作台配置 API Key）'),
          );
        }
        for (const v of voices) {
          options.push(h('option', { key: v.id, value: v.id }, v.name || v.id));
        }
        return h(
          'div',
          { className: 'jbx-cfg-item-col' },
          h('label', { className: 'jbx-cfg-label', htmlFor: 'jbx-bundle-voice-select' }, '默认音色'),
          h(
            'select',
            {
              id: 'jbx-bundle-voice-select',
              className: 'jbx-cfg-select',
              value: cfg.defaultVoiceId || '',
              onChange: e => {
                const voiceId = e.target.value;
                const found = voices.find(v => v.id === voiceId);
                onPatch({
                  defaultVoiceId: voiceId,
                  defaultVoiceName: (found && found.name) || '',
                });
              },
            },
            ...options,
          ),
        );
      }

      /* -------- Native Plugin Manager Config Panel (plugins.bundle.config) -------- */
      function PluginBundleConfig() {
        const store = useVoiceStore();
        const cfg = store.config;
        const data = store.status;
        const [busy, setBusy] = React.useState(false);
        const [feedback, setFeedback] = React.useState(null);
        const feedbackAttempt = React.useRef(0);

        React.useEffect(() => {
          if (!store.status) {
            voiceStore.refresh().catch(() => {});
          }
        }, []);

        const balanceText =
          data && typeof data.balanceNum === 'number' ? data.balanceNum.toFixed(1) : '—';
        const apiBadge = describeApiBadge(data);
        const cookieBadge = describeCookieBadge(data);
        const checkinBadge = describeCheckinBadge(data);

        const refreshNow = async () => {
          const attempt = ++feedbackAttempt.current;
          setBusy(true);
          setFeedback(null);
          try {
            await voiceStore.refresh(true);
            if (attempt === feedbackAttempt.current) setFeedback({ kind: 'ok', text: '状态与音色列表已刷新。' });
          } catch (e) {
            if (attempt === feedbackAttempt.current) setFeedback({ kind: 'error', text: e.message || '刷新失败' });
          } finally {
            setBusy(false);
          }
        };

        const patchConfig = async patch => {
          const attempt = ++feedbackAttempt.current;
          setFeedback(null);
          try {
            await voiceStore.updateConfig(patch);
          } catch (e) {
            if (attempt === feedbackAttempt.current) setFeedback({ kind: 'error', text: e.message || '保存配置失败' });
          }
        };

        const feedbackEl = feedback
          ? h(
              'div',
              { className: 'jbx-cfg-note', 'data-error': feedback.kind === 'error' || undefined, role: feedback.kind === 'error' ? 'alert' : 'status' },
              feedback.text,
            )
          : null;

        return h(
          'section',
          {
            className: 'jbx-cfg-card',
            'aria-label': '大肥鱼语音插件配置',
            'data-window-drag-exclude': 'true',
          },
          h(
            'div',
            { className: 'jbx-cfg-head' },
            h('div', { className: 'jbx-cfg-title' }, h(Icon, { size: 18 }), '大肥鱼语音 · 快捷配置'),
            h(
              'div',
              { className: 'jbx-cfg-chips' },
              h('span', { className: 'jbx-chip', ...chipAttrs(apiBadge.tone) }, apiBadge.text),
              h('span', { className: 'jbx-chip' }, `余额 ${balanceText}`),
              h('span', { className: 'jbx-chip', ...chipAttrs(cookieBadge.tone) }, cookieBadge.text),
              h(
                'span',
                { className: 'jbx-chip', ...chipAttrs(checkinBadge.tone) },
                checkinBadge.text,
              ),
            ),
          ),
          h(
            'div',
            { className: 'jbx-cfg-grid' },
            h(
              'div',
              { className: 'jbx-cfg-item' },
              h(
                'div',
                null,
                h('div', { className: 'jbx-cfg-label' }, '自动朗读'),
                h('div', { className: 'jbx-cfg-sub' }, '新回复完成后自动语音播报'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'jbx-cfg-btn',
                  'data-active': Boolean(cfg.autoRead) || undefined,
                  onClick: () => patchConfig({ autoRead: !cfg.autoRead }),
                },
                cfg.autoRead ? '已开启' : '已关闭',
              ),
            ),
            h(
              'div',
              { className: 'jbx-cfg-item' },
              h(
                'div',
                null,
                h('div', { className: 'jbx-cfg-label' }, '朗读模式'),
                h('div', { className: 'jbx-cfg-sub' }, '概要提取结论 / 全文分段朗读'),
              ),
              h(
                'div',
                { className: 'jbx-pop-seg' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'jbx-cfg-btn',
                    'data-active': cfg.readMode !== 'full' || undefined,
                    onClick: () => patchConfig({ readMode: 'summary' }),
                  },
                  '概要',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'jbx-cfg-btn',
                    'data-active': cfg.readMode === 'full' || undefined,
                    onClick: () => patchConfig({ readMode: 'full' }),
                  },
                  '全文',
                ),
              ),
            ),
          ),
          renderBundleVoiceSelect(store.voices, cfg, patchConfig),
          feedbackEl,
          h(
            'div',
            { className: 'jbx-cfg-foot' },
            h(
              'button',
              {
                type: 'button',
                className: 'jbx-cfg-btn',
                disabled: busy,
                onClick: refreshNow,
              },
              busy ? '刷新中…' : '立即刷新状态',
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'jbx-cfg-btn',
                'data-primary': true,
                onClick: switchToBreezeView,
              },
              '打开完整大肥鱼工作台',
            ),
          ),
        );
      }

      /* -------- Sidebar Studio (BreezeView / Main) -------- */
      function BreezeView() {
        const store = useVoiceStore();
        const pState = usePlayer();
        const data = store.status;
        const voices = store.voices;
        const emotionPresets = store.emotionPresets;
        const cfg = store.config;

        const [error, setError] = React.useState(null);
        const [notice, setNotice] = React.useState(null);
        const [busy, setBusy] = React.useState('');
        const [keyInput, setKeyInput] = React.useState('');
        const [showCookieBox, setShowCookieBox] = React.useState(false);
        const [cookieInput, setCookieInput] = React.useState('');
        const [showLedger, setShowLedger] = React.useState(false);

        const [text, setText] = React.useState('主人，今天的 token 够用吗？[笑]');
        const [instruction, setInstruction] = React.useState(
          cfg.defaultInstruction || '活泼一点，语速稍快',
        );
        const [speedDraft, setSpeedDraft] = React.useState(null);
        const speedSave = React.useRef(null);
        const displaySpeed = speedDraft ?? (cfg.speed || 1.0);

        /* Package B: Voice Workshop states */
        const [workshopTab, setWorkshopTab] = React.useState('library');
        const [voiceSearch, setVoiceSearch] = React.useState('');
        const [voiceFilter, setVoiceFilter] = React.useState('all');

        const [designDesc, setDesignDesc] = React.useState(DESIGN_TEMPLATES[0].desc);
        const [designSampleText, setDesignSampleText] = React.useState(
          '你好呀老大，我是你刚刚用一句话设计出来的专属音色，听听看喜欢吗？',
        );
        const [designCandidates, setDesignCandidates] = React.useState([]);
        const [selectedDesignId, setSelectedDesignId] = React.useState('');
        const [designSaveName, setDesignSaveName] = React.useState('大肥鱼·定制设计');
        const [designSetDefault, setDesignSetDefault] = React.useState(true);

        const [cloneFile, setCloneFile] = React.useState(null);
        const [cloneName, setCloneName] = React.useState('大肥鱼（专属克隆）');
        const [cloneDesc, setCloneDesc] = React.useState('');
        const [cloneDenoise, setCloneDenoise] = React.useState(true);
        const [cloneAutoSave, setCloneAutoSave] = React.useState(true);

        async function refresh(silent, force = false) {
          if (!silent) setBusy('refresh');
          try {
            await voiceStore.refresh(force);
            setError(null);
          } catch (e) {
            if (!silent || !voiceStore.getSnapshot().status) {
              setError(e.message);
            }
          } finally {
            if (!silent) setBusy('');
          }
        }

        React.useEffect(() => {
          refresh(true);
          const timer = setInterval(() => refresh(true), 30000);
          return () => clearInterval(timer);
        }, []);

        async function run(name, fn) {
          setBusy(name);
          setNotice(null);
          setError(null);
          try {
            const value = await fn();
            if (value) setNotice(value);
            await refresh(true);
          } catch (e) {
            setError(e.message);
          } finally {
            setBusy('');
          }
        }

        const saveKey = () =>
          run('key', async () => {
            const trimmed = keyInput.trim();
            if (!trimmed) throw Error('请先粘贴 brz_ 开头的 API Key');
            if (!/^brz_[A-Za-z0-9]+$/.test(trimmed)) {
              throw Error('API Key 格式错误，请粘贴 brz_ 开头的完整密钥');
            }
            await api('login', { apiKey: trimmed }, true);
            setKeyInput('');
            return { kind: 'ok', text: 'API Key 已保存并完成账户校验。' };
          });

        const saveCookiesManual = () =>
          run('cookies', async () => {
            if (!cookieInput.trim()) {
              throw Error('请粘贴 Cookie-Editor 导出的 JSON 数组或 Netscape cookies.txt 内容');
            }
            const res = await api('cookies', { cookies: cookieInput.trim() }, true);
            setCookieInput('');
            setShowCookieBox(false);
            const verifiedMsg = res.verified
              ? `验证通过（当前余额 ${res.balance ?? '—'}）`
              : `已写入，但在线校验未通过（${res.verifyError || '请检查登录态'}）`;
            return {
              kind: res.verified ? 'ok' : 'warn',
              text: `已成功导入 ${res.count} 个 Cookie，${verifiedMsg}。`,
            };
          });

        const checkin = () =>
          run('checkin', async () => {
            const result = await api('checkin', {}, true);
            if (result.status === 'ok') {
              const plus =
                typeof result.credits === 'number' ? ' +' + result.credits + ' 积分' : '';
              const how =
                result.mode === 'http'
                  ? '（纯 HTTP 静默领取）'
                  : result.mode === 'attach'
                    ? '（复用日常 Chrome）'
                    : '（Playwright 兜底）';
              return {
                kind: 'ok',
                text: '签到成功' + plus + how + '，当前余额 ' + result.balance + '。',
              };
            }
            if (result.status === 'already') {
              return {
                kind: 'ok',
                text:
                  '今天已经领过了（' +
                  (result.nextReset
                    ? '下次重置 ' + fmtReset(result.nextReset)
                    : '明天 08:00 重置') +
                  '）。',
              };
            }
            if (result.status === 'not_available') {
              return {
                kind: 'ok',
                text:
                  '登录态有效，当前暂不可领' +
                  (result.nextReset ? '（下次重置 ' + fmtReset(result.nextReset) + '）' : '') +
                  '。自动签到会在重置后静默领取。',
              };
            }
            if (result.status === 'login_required') {
              return {
                kind: 'warn',
                text: '登录态已过期：请在 Chrome 打开登录页重新登录（扩展会自动同步），或点「粘贴 Cookie」手动更新。',
              };
            }
            if (result.status === 'no_imported_profile') {
              return {
                kind: 'warn',
                text: '还没有可用登录态：请先通过扩展同步或点击「粘贴 Cookie」导入。',
              };
            }
            return {
              kind: 'warn',
              text: '签到未完成：' + (result.hint || result.message || result.status),
            };
          });

        const exportAuth = () =>
          run('export', async () => {
            const result = await api('export', {}, true);
            if (result.status === 'exported' && result.verified) {
              return {
                kind: 'ok',
                text:
                  '已从调试 Chrome 导出 ' +
                  result.cookies +
                  ' 个 Cookie 并验证有效；后续签到将直接使用 HTTP 静默领取。',
              };
            }
            if (result.status === 'exported' && !result.verified) {
              return {
                kind: 'warn',
                text: 'Cookie 已导出，但页面仍处于未登录状态，请确认浏览器已登录 Breeze。',
              };
            }
            if (result.status === 'no_chrome') {
              return {
                kind: 'warn',
                text: '未检测到开启远程调试的 Chrome；推荐使用 Chrome 扩展自动同步或点击「粘贴 Cookie」直接导入。',
              };
            }
            return { kind: 'warn', text: result.hint || result.message || result.status };
          });

        const openLogin = () =>
          run('login', async () => {
            await api('login', { web: true }, true);
            return {
              kind: 'ok',
              text: '已在默认浏览器打开 Breeze 登录页。登录成功后，Chrome 扩展会自动把新 Cookie 同步给插件。',
            };
          });

        const toggleAutoCheckin = () =>
          run('auto', async () => {
            const next = !cfg.autoCheckin;
            await voiceStore.updateConfig({ autoCheckin: next });
            return {
              kind: 'ok',
              text: next
                ? '自动签到已开启（宿主每 30 分钟检查一次，可领时静默领取）。'
                : '自动签到已关闭。',
            };
          });

        const saveVoicePreference = patch => {
          setError(null);
          return voiceStore.updateConfig(patch).catch(e => setError(e.message));
        };

        const selectDefaultVoice = (voiceId, voiceName) => {
          const vObj = voices.find(v => v.id === voiceId);
          const name = voiceName || (vObj && vObj.name) || voiceId;
          return saveVoicePreference({ defaultVoiceId: voiceId, defaultVoiceName: name });
        };

        const selectEmotionPreset = preset => {
          setInstruction(preset.instruction);
          return saveVoicePreference({
            emotionPreset: preset.id,
            defaultInstruction: preset.instruction,
          });
        };

        const changeSpeed = val => {
          const speed = Math.min(2.0, Math.max(0.5, Number(val) || 1.0));
          setSpeedDraft(speed);
          clearTimeout(speedSave.current);
          const timer = setTimeout(async () => {
            await saveVoicePreference({ speed });
            if (speedSave.current === timer) setSpeedDraft(null);
          }, 200);
          speedSave.current = timer;
        };

        const previewVoiceSample = voiceId => {
          const targetVoice = voiceId || cfg.defaultVoiceId;
          if (!targetVoice) return;
          const vObj = voices.find(v => v.id === targetVoice);
          const url = `api/juzi.breeze.preview?voiceId=${encodeURIComponent(targetVoice)}`;
          player
            .playUrl(url, {
              targetId: 'preview:' + targetVoice,
              fallbackUrl: vObj && vObj.preview_url ? vObj.preview_url : undefined,
              label: `样音试听：${(vObj && vObj.name) || targetVoice}`,
              text: `免积分样音试听：${(vObj && vObj.name) || targetVoice}`,
            })
            .catch(e => setError(e.message));
        };

        const speak = () =>
          run('tts', async () => {
            const trimmed = text.trim();
            if (!trimmed) throw Error('请输入要合成的台词文本');
            if (trimmed.length > 1000) throw Error('单次合成文本不能超过 1000 个字符');
            const clip = await player.speakText(trimmed, {
              raw: true,
              targetId: 'studio',
              voiceId: cfg.defaultVoiceId,
              instruction: instruction.trim(),
              emotion: cfg.emotionPreset,
              speed: displaySpeed,
            });
            if (!clip) return null;
            const dur =
              typeof clip.durationSeconds === 'number'
                ? ` · ${clip.durationSeconds.toFixed(1)}s`
                : '';
            return {
              kind: 'ok',
              text: `语音合成完成（${Math.max(1, Math.round((clip.bytes || 0) / 1024))} KB${dur}），正在播放。`,
            };
          });

        const playHistoryItem = item => {
          const url = audioUrlOf(item.url || item.file);
          player
            .playUrl(url, {
              targetId: 'hist:' + item.file,
              file: item.file,
              bytes: item.bytes,
              durationSeconds: item.durationSeconds,
              text: item.text || item.file,
            })
            .catch(e => setError(e.message));
        };

        const removeHistoryItem = file =>
          run('del_audio', async () => {
            await api('delete_audio', { name: file, file }, true);
            if (pState.activeClip && pState.activeClip.file === file) {
              player.setActiveClip(null);
            }
            return null;
          });

        const clearAllHistory = () =>
          run('clear_audio', async () => {
            const res = await api('delete_audio', { all: true }, true);
            player.setActiveClip(null);
            return { kind: 'ok', text: `已清理 ${res.deleted || 0} 条本地试听缓存。` };
          });

        /* Package B handlers */
        const deleteCustomVoice = voice =>
          run('del_voice', async () => {
            const res = await api('delete_voice', { voiceId: voice.id }, true);
            return {
              kind: 'ok',
              text: `已删除自定义音色「${voice.name}」（释放 1 个免费音色槽位）。`,
            };
          });

        const generateDesignCandidates = () =>
          run('design', async () => {
            const desc = designDesc.trim();
            if (desc.length < 3 || desc.length > 500) {
              throw Error('音色描述需在 3 ~ 500 个字符之间');
            }
            const res = await api(
              'design',
              {
                description: desc,
                text: designSampleText.trim() || undefined,
                language: 'zh',
              },
              true,
            );
            const list = Array.isArray(res && res.previews) ? res.previews : [];
            setDesignCandidates(list);
            if (list.length) setSelectedDesignId(list[0].id);
            return {
              kind: 'ok',
              text: `已生成 ${list.length} 个候选音色，可点击「试听」挑选并保存到槽位。`,
            };
          });

        const saveDesignedVoice = () =>
          run('design_save', async () => {
            if (!selectedDesignId) throw Error('请先选择要保存的候选音色');
            const name = designSaveName.trim();
            if (!name) throw Error('请输入保存音色名称');
            const res = await api(
              'design_save',
              {
                id: selectedDesignId,
                name,
                description: designDesc.trim(),
                language: 'zh',
                setAsDefault: designSetDefault,
              },
              true,
            );
            return {
              kind: 'ok',
              text: `已保存定制音色「${res.name || name}」（ID: ${res.voiceId}）${designSetDefault ? '并设为默认音色' : ''}。`,
            };
          });

        const pickCloneFile = e => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          if (f.size > 5 * 1024 * 1024) {
            setError('样本音频文件不能超过 5 MB');
            e.target.value = '';
            return;
          }
          setError(null);
          setCloneFile(f);
        };

        const uploadAndCloneVoice = () =>
          run('clone', async () => {
            if (!cloneFile) throw Error('请先选择 5MB 以内的音频样本文件');
            const name = cloneName.trim();
            if (!name) throw Error('请输入新音色名称');

            const dataUrl = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result || ''));
              reader.onerror = () => reject(Error('读取本地音频样本失败'));
              reader.readAsDataURL(cloneFile);
            });
            const audioBase64 = dataUrl.replace(/^data:[^,]*,/, '');
            const res = await api(
              'clone',
              {
                name,
                description: cloneDesc.trim(),
                audioBase64,
                fileName: cloneFile.name,
                mimeType: cloneFile.type || 'audio/wav',
                denoise: cloneDenoise,
                language: 'zh',
                autoSave: cloneAutoSave,
              },
              true,
            );
            const newVoiceId = res.voiceId || res.generatedVoiceId;
            if (res.previewUrl) {
              player
                .playUrl(audioUrlOf(res.previewUrl), {
                  targetId: 'clone:' + (newVoiceId || Date.now()),
                  label: `克隆样音：${res.name || name}`,
                  text: `克隆样音：${res.name || name}`,
                })
                .catch(() => {});
            }
            return {
              kind: 'ok',
              text: `样本克隆成功：「${res.name || name}」（ID: ${newVoiceId || '—'}）${res.saved ? '，已存入音色槽位' : ''}。`,
            };
          });

        const appendTag = tag => {
          setText(prev => (prev.endsWith(' ') || !prev ? prev + tag : prev + ' ' + tag));
        };

        const balance =
          data && typeof data.balanceNum === 'number' ? data.balanceNum.toFixed(1) : '—';
        const statusChip = !data
          ? error
            ? '连接异常'
            : '读取中…'
          : data.error
            ? 'API 异常'
            : data.configured
              ? '已连接'
              : '未配置 Key';
        const expDays = daysUntil(data && data.authExpiresAt);
        const expWarn = expDays !== null && expDays <= 3;
        const expExpired = expDays !== null && expDays < 0;
        const recentTts = (data && Array.isArray(data.history) ? data.history : []).slice(0, 8);
        const selectedVoiceObj = voices.find(v => v.id === cfg.defaultVoiceId);
        const activeClip = pState.activeClip;

        const filteredVoices = voices.filter(v => {
          const isPublic = isPublicVoice(v);
          if (voiceFilter === 'custom' && isPublic) return false;
          if (voiceFilter === 'public' && !isPublic) return false;
          if (voiceSearch.trim()) {
            const q = voiceSearch.trim().toLowerCase();
            const hay = `${v.name} ${v.description} ${v.id} ${v.origin}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        const customVoiceCount = voices.filter(v => !isPublicVoice(v)).length;

        return h(
          'section',
          { className: 'jbx', 'aria-label': 'Breeze 账户与语音工作台' },
          h(
            'h1',
            null,
            h(Icon, { size: 22 }),
            '大肥鱼 · 语音与账户',
            h('span', { className: 'jbx-grow' }),
            h(
              'span',
              {
                className: 'jbx-chip',
                'data-ok': Boolean(data && data.configured && !data.error),
                'data-warn': Boolean(data && data.error),
              },
              statusChip,
            ),
            h(
              'button',
              { onClick: () => refresh(false, true), disabled: busy === 'refresh' },
              busy === 'refresh' ? '刷新中…' : '刷新',
            ),
          ),

          /* 1. 账户与每日签到卡片 (+ 账单明细) */
          h(
            'div',
            { className: 'jbx-card' },
            h('div', { className: 'jbx-muted' }, '剩余积分'),
            h(
              'div',
              { className: 'jbx-credits-wrap' },
              h('div', { className: 'jbx-credits' }, balance),
              data && data.dailyClaim && data.dailyClaim.amount
                ? h(
                    'span',
                    { className: 'jbx-muted' },
                    `每日额度 +${data.dailyClaim.amount}` +
                      (data.dailyClaim.nextReset
                        ? ` · 下次重置 ${fmtReset(data.dailyClaim.nextReset)}`
                        : ''),
                  )
                : null,
            ),
            h(
              'div',
              { className: 'jbx-row', style: { marginTop: 8 } },
              h(
                'span',
                { className: 'jbx-chip', 'data-ok': Boolean(data && data.cookieSyncAt) },
                data && data.cookieSyncAt
                  ? 'Cookie 同步 ' + fmtReset(data.cookieSyncAt)
                  : 'Cookie 未同步',
              ),
              h(
                'span',
                {
                  className: 'jbx-chip',
                  'data-ok': Boolean(data && data.authExported && !expWarn && !expExpired),
                  'data-warn': Boolean(expWarn && !expExpired),
                  'data-bad': Boolean(expExpired),
                },
                data && data.authExpiresAt
                  ? (expExpired
                      ? '登录态已过期 '
                      : expWarn
                        ? `登录态剩 ${expDays} 天 · `
                        : '登录态至 ') + fmtDate(data.authExpiresAt)
                  : data && data.authExported
                    ? `登录态已就绪 (${data.cookieCount || 0})`
                    : '未导入登录态',
              ),
              h(
                'span',
                {
                  className: 'jbx-chip',
                  'data-ok': Boolean(
                    data &&
                      data.dailyClaim &&
                      (data.dailyClaim.available || data.dailyClaim.claimedToday),
                  ),
                  'data-warn': Boolean(data && data.cookieError),
                },
                data && data.dailyClaim
                  ? data.dailyClaim.available
                    ? '今日可领'
                    : data.dailyClaim.claimedToday
                      ? '今日已领'
                      : '未到领取时间'
                  : data && data.cookieError
                    ? 'Cookie 待更新'
                    : '签到状态未知',
              ),
              h(
                'span',
                { className: 'jbx-chip', 'data-ok': Boolean(cfg.autoCheckin) },
                '自动签到 ' + (cfg.autoCheckin ? '开' : '关'),
              ),
              h(
                'span',
                { className: 'jbx-chip', 'data-warn': data && data.commercial === false },
                data && data.commercial ? '可商用' : '仅非商用',
              ),
              h('span', { className: 'jbx-chip' }, '并发 ' + ((data && data.concurrency) || '—')),
            ),
            h(
              'div',
              { className: 'jbx-muted', style: { marginTop: 8 } },
              '上次签到：' +
                ((data && data.lastCheckin && fmtReset(data.lastCheckin)) || '从未') +
                (data && data.lastCheckinResult ? ' · 结果 ' + data.lastCheckinResult : '') +
                (data && data.lastError ? ' · 提示：' + data.lastError : '') +
                (data && data.error ? ' · API 错误：' + data.error : ''),
            ),
            h(
              'div',
              { className: 'jbx-row', style: { marginTop: 12 } },
              h(
                'button',
                { 'data-primary': true, onClick: checkin, disabled: Boolean(busy) },
                busy === 'checkin' ? '签到中…' : '立即签到',
              ),
              h(
                'button',
                {
                  onClick: () => setShowCookieBox(v => !v),
                  disabled: Boolean(busy),
                  title: '直接粘贴 Cookie-Editor 导出的 JSON 或 Netscape cookies.txt',
                },
                showCookieBox ? '收起 Cookie 导入' : '粘贴 Cookie',
              ),
              h(
                'button',
                { onClick: toggleAutoCheckin, disabled: Boolean(busy) },
                cfg.autoCheckin ? '自动签到：开' : '自动签到：关',
              ),
              h(
                'button',
                {
                  'data-active': showLedger || undefined,
                  onClick: () => setShowLedger(v => !v),
                },
                '📊 账单明细',
              ),
              h(
                'button',
                {
                  onClick: openLogin,
                  disabled: Boolean(busy),
                  title: '在默认浏览器打开 Breeze 登录页',
                },
                '登录页',
              ),
              h(
                'button',
                {
                  onClick: exportAuth,
                  disabled: Boolean(busy),
                  title: '备用：从开启远程调试的 Chrome 只读导出 Cookie',
                },
                busy === 'export' ? '导出中…' : 'CDP 导出',
              ),
            ),
            showLedger
              ? h(
                  'div',
                  { className: 'jbx-ledger', 'aria-label': '积分账单明细' },
                  h(
                    'div',
                    { className: 'jbx-ledger-col' },
                    h(
                      'div',
                      { style: { fontWeight: 600, fontSize: 12.5, marginBottom: 6 } },
                      `签到 / 入账 (${(data && data.topups && data.topups.length) || 0})`,
                    ),
                    data && data.topups && data.topups.length
                      ? data.topups.map((item, idx) =>
                          h(
                            'div',
                            { key: idx, className: 'jbx-ledger-item' },
                            h(
                              'span',
                              { className: 'jbx-history-text', title: item.description },
                              item.description || '每日签到入账',
                            ),
                            h(
                              'span',
                              { className: 'jbx-muted jbx-mono' },
                              item.createdAt ? fmtReset(item.createdAt) : '',
                            ),
                            h(
                              'span',
                              {
                                className: 'jbx-mono',
                                style: { color: 'var(--jbx-good)', fontWeight: 600 },
                              },
                              `+${item.amount ?? 400}`,
                            ),
                          ),
                        )
                      : h('div', { className: 'jbx-muted' }, '暂无近期签到或入账记录'),
                  ),
                  h(
                    'div',
                    { className: 'jbx-ledger-col' },
                    h(
                      'div',
                      { style: { fontWeight: 600, fontSize: 12.5, marginBottom: 6 } },
                      `语音消耗 (${(data && data.charges && data.charges.length) || 0})`,
                    ),
                    data && data.charges && data.charges.length
                      ? data.charges.map((item, idx) =>
                          h(
                            'div',
                            { key: idx, className: 'jbx-ledger-item' },
                            h(
                              'span',
                              { className: 'jbx-history-text', title: item.description },
                              item.description || 'TTS 语音合成',
                            ),
                            h(
                              'span',
                              { className: 'jbx-muted jbx-mono' },
                              item.createdAt ? fmtReset(item.createdAt) : '',
                            ),
                            h(
                              'span',
                              { className: 'jbx-muted jbx-mono' },
                              `-${Math.abs(Number(item.amount || 0)).toFixed(1)}`,
                            ),
                          ),
                        )
                      : h('div', { className: 'jbx-muted' }, '暂无近期语音消耗记录'),
                  ),
                )
              : null,
            showCookieBox
              ? h(
                  'div',
                  { className: 'jbx-drawer' },
                  h(
                    'div',
                    { className: 'jbx-muted', style: { marginBottom: 6 } },
                    '支持粘贴 Cookie-Editor 导出的 JSON 数组，或 Netscape cookies.txt 内容（仅提取 breezeblue.ai 相关 Cookie 保存到本机 auth.json）：',
                  ),
                  h('textarea', {
                    placeholder:
                      '[{"domain":".breezeblue.ai","name":"breeze_blue_session","value":"..."}]',
                    value: cookieInput,
                    onChange: e => setCookieInput(e.target.value),
                    style: {
                      minHeight: 74,
                      fontFamily: 'ui-monospace, Consolas, monospace',
                      fontSize: 12,
                    },
                  }),
                  h(
                    'div',
                    { className: 'jbx-row', style: { marginTop: 8 } },
                    h(
                      'button',
                      { 'data-primary': true, onClick: saveCookiesManual, disabled: Boolean(busy) },
                      busy === 'cookies' ? '导入并校验中…' : '保存并验证 Cookie',
                    ),
                    h(
                      'button',
                      { onClick: () => setShowCookieBox(false), disabled: Boolean(busy) },
                      '取消',
                    ),
                  ),
                )
              : null,
          ),

          /* 2. API Key 卡片 */
          h(
            'div',
            { className: 'jbx-card' },
            h(
              'div',
              { className: 'jbx-row' },
              h('h2', null, 'API Key'),
              data && data.plan
                ? h('span', { className: 'jbx-chip', 'data-ok': true }, '套餐 ' + data.plan)
                : null,
            ),
            h(
              'div',
              { className: 'jbx-muted', style: { marginTop: 4 } },
              data && data.configured
                ? `已保存（${data.apiKeyMasked || '尾号 ' + data.keyTail} · 落盘于 $DSH_HOME/breeze/config.json）`
                : '尚未配置 API Key，请粘贴 brz_ 开头的密钥。',
            ),
            h(
              'div',
              { className: 'jbx-row', style: { marginTop: 8 } },
              h('input', {
                type: 'password',
                placeholder: data && data.configured ? '如需更换，请粘贴新的 brz_...' : 'brz_...',
                value: keyInput,
                onChange: e => setKeyInput(e.target.value),
              }),
              h(
                'button',
                { onClick: saveKey, disabled: Boolean(busy) },
                busy === 'key' ? '校验中…' : '保存并校验',
              ),
            ),
          ),

          /* 3. 语音合成与试听 Studio Card (Package C & D) */
          h(
            'div',
            { className: 'jbx-card' },
            h(
              'div',
              { className: 'jbx-row' },
              h('h2', null, '语音合成与试听'),
              cfg.defaultVoiceId
                ? h('span', { className: 'jbx-chip jbx-mono' }, cfg.defaultVoiceId)
                : null,
              h('span', { className: 'jbx-grow' }),
              h(
                'span',
                {
                  className: 'jbx-muted',
                  style: { color: text.length > 1000 ? 'var(--jbx-bad)' : undefined },
                },
                `${text.length} / 1000 字符`,
              ),
            ),
            /* Voice selector + Free Preview + WAV Download */
            h(
              'div',
              { className: 'jbx-row', style: { marginTop: 10 } },
              h(
                'select',
                {
                  value: cfg.defaultVoiceId || '',
                  onChange: e => selectDefaultVoice(e.target.value),
                  'aria-label': '音色选择',
                  style: { flex: 1, minWidth: 180 },
                },
                voices.length
                  ? voices.map(v =>
                      h(
                        'option',
                        { key: v.id, value: v.id },
                        `${v.name} · ${v.origin || 'custom'}${v.gender ? ' (' + v.gender + ')' : ''}`,
                      ),
                    )
                  : h(
                      'option',
                      { value: cfg.defaultVoiceId || '' },
                      cfg.defaultVoiceName || cfg.defaultVoiceId || '默认音色',
                    ),
              ),
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => previewVoiceSample(cfg.defaultVoiceId),
                  disabled: !cfg.defaultVoiceId,
                  title: '播放官方样音预览，不消耗任何积分',
                },
                '🆓 免积分试听样音',
              ),
              activeClip && activeClip.file
                ? h(
                    'a',
                    {
                      className: 'jbx-btn',
                      href: audioUrlOf(activeClip.file, true),
                      download: activeClip.file,
                      title: '下载当前合成的 WAV 音频文件',
                    },
                    '⬇ 下载 WAV',
                  )
                : null,
            ),
            selectedVoiceObj && selectedVoiceObj.description
              ? h(
                  'div',
                  { className: 'jbx-muted', style: { marginTop: 5 } },
                  '音色说明：' + selectedVoiceObj.description,
                )
              : null,

            /* Package D: 大肥鱼专属情绪预设档 */
            h(
              'div',
              { className: 'jbx-row', style: { marginTop: 10 } },
              h('span', { className: 'jbx-muted' }, '情绪预设：'),
              emotionPresets.map(preset =>
                h(
                  'button',
                  {
                    key: preset.id,
                    type: 'button',
                    'data-mini': true,
                    'data-active': cfg.emotionPreset === preset.id || undefined,
                    onClick: () => selectEmotionPreset(preset),
                    title: preset.instruction,
                  },
                  preset.label,
                ),
              ),
            ),

            /* Package C: Speed Slider (0.5x ~ 2.0x) */
            h(
              'div',
              { className: 'jbx-row', style: { marginTop: 10 } },
              h('span', { className: 'jbx-muted' }, '合成语速：'),
              h('input', {
                type: 'range',
                min: 0.5,
                max: 2.0,
                step: 0.05,
                value: displaySpeed,
                onChange: e => changeSpeed(e.target.value),
                'aria-label': '语速调节',
                style: { width: 160 },
              }),
              h(
                'span',
                { className: 'jbx-chip jbx-mono' },
                `${displaySpeed.toFixed(2)}x${speedDraft === null ? '' : ' · 正在保存'}`,
              ),
              displaySpeed !== 1.0
                ? h(
                    'button',
                    {
                      type: 'button',
                      'data-mini': true,
                      onClick: () => changeSpeed(1.0),
                    },
                    '重置 1.0x',
                  )
                : null,
            ),

            h('textarea', {
              value: text,
              onChange: e => setText(e.target.value),
              'aria-label': '待合成文本',
              placeholder: '输入要合成的台词，支持插入语气标签…',
              style: { marginTop: 10 },
            }),
            h(
              'div',
              { className: 'jbx-row', style: { marginTop: 6 } },
              h('span', { className: 'jbx-muted' }, '快捷标签：'),
              EXPRESSION_TAGS.map(tag =>
                h(
                  'button',
                  {
                    key: tag,
                    'data-mini': true,
                    type: 'button',
                    onClick: () => appendTag(tag),
                  },
                  tag,
                ),
              ),
            ),
            h(
              'div',
              { className: 'jbx-row', style: { marginTop: 8 } },
              h('input', {
                type: 'text',
                placeholder: '演技指令（可选，如：活泼一点，语速稍快）',
                value: instruction,
                onChange: e => setInstruction(e.target.value),
              }),
              h(
                'button',
                {
                  'data-primary': true,
                  onClick: speak,
                  disabled: Boolean(busy) || !text.trim() || text.length > 1000,
                },
                busy === 'tts' ? '合成中…' : '生成并播放',
              ),
            ),

            activeClip
              ? h(
                  'div',
                  { className: 'jbx-audio-box' },
                  h(
                    'div',
                    { className: 'jbx-row' },
                    h(
                      'span',
                      {
                        className: 'jbx-muted',
                        style: { fontWeight: 500, color: 'var(--jbx-text)' },
                      },
                      '当前播放：' + (activeClip.text || activeClip.file || '样音试听').slice(0, 42),
                    ),
                    h('span', { className: 'jbx-grow' }),
                    activeClip.file
                      ? h(
                          'span',
                          { className: 'jbx-muted jbx-mono' },
                          `${activeClip.file} · ${Math.max(1, Math.round((activeClip.bytes || 0) / 1024))} KB` +
                            (typeof activeClip.durationSeconds === 'number'
                              ? ` · ${activeClip.durationSeconds.toFixed(1)}s`
                              : ''),
                        )
                      : null,
                  ),
                  h('audio', {
                    key: activeClip.url,
                    className: 'jbx-audio',
                    src: activeClip.url,
                    controls: true,
                  }),
                )
              : null,

            recentTts.length
              ? h(
                  'div',
                  { className: 'jbx-history' },
                  h(
                    'div',
                    { className: 'jbx-row' },
                    h(
                      'span',
                      { className: 'jbx-muted', style: { fontWeight: 500 } },
                      `最近本地合成缓存（${recentTts.length} 条，直接回放不扣积分）`,
                    ),
                    h('span', { className: 'jbx-grow' }),
                    h(
                      'button',
                      {
                        'data-mini': true,
                        onClick: clearAllHistory,
                        disabled: Boolean(busy),
                      },
                      '清空缓存',
                    ),
                  ),
                  h(
                    'div',
                    { className: 'jbx-history-list' },
                    recentTts.map(item =>
                      h(
                        'div',
                        { key: item.file, className: 'jbx-history-item' },
                        h(
                          'div',
                          { className: 'jbx-history-text', title: item.text || item.file },
                          item.text || item.file,
                        ),
                        h(
                          'span',
                          { className: 'jbx-muted jbx-mono' },
                          (typeof item.durationSeconds === 'number'
                            ? `${item.durationSeconds.toFixed(1)}s · `
                            : '') + `${Math.max(1, Math.round((item.bytes || 0) / 1024))}KB`,
                        ),
                        h(
                          'button',
                          {
                            'data-mini': true,
                            onClick: () => playHistoryItem(item),
                          },
                          '回放',
                        ),
                        item.file
                          ? h(
                              'a',
                              {
                                className: 'jbx-btn',
                                'data-mini': true,
                                href: audioUrlOf(item.file, true),
                                download: item.file,
                                title: '下载 WAV 文件',
                              },
                              '下载',
                            )
                          : null,
                        h(
                          'button',
                          {
                            'data-mini': true,
                            onClick: () => removeHistoryItem(item.file),
                            disabled: Boolean(busy),
                            title: '删除此条本地缓存',
                          },
                          '×',
                        ),
                      ),
                    ),
                  ),
                )
              : null,

            h(
              'div',
              { className: 'jbx-muted', style: { marginTop: 10 } },
              '语音由 BreezeBlue API 合成（24kHz WAV），按字符计费；本地最多自动保留最近 40 条（32MB）合成录音。',
            ),
          ),

          /* 4. 对话朗读与贴心陪伴 Card (Package A & D) */
          h(
            'div',
            { className: 'jbx-card' },
            h(
              'div',
              { className: 'jbx-row' },
              h('h2', null, '对话朗读与贴心陪伴'),
              h('span', { className: 'jbx-grow' }),
              h(
                'button',
                {
                  type: 'button',
                  'data-mini': true,
                  disabled: Boolean(busy),
                  onClick: () =>
                    run('companion_test', async () => {
                      const res = await api(
                        'companion',
                        { mood: 'comfort', lateNight: new Date().getHours() >= 23 },
                        true,
                      );
                      if (res && (res.url || res.file)) {
                        await player.playUrl(audioUrlOf(res.url || res.file), {
                          targetId: 'companion:manual',
                          file: res.file,
                          text: res.text || '大肥鱼贴心陪伴',
                        });
                      }
                      return { kind: 'ok', text: '已触发大肥鱼贴心语音陪伴。' };
                    }),
                },
                '✨ 试听陪伴鼓励',
              ),
              h(
                'button',
                {
                  type: 'button',
                  'data-mini': true,
                  disabled: Boolean(busy),
                  onClick: () =>
                    run('meal_test', async () => {
                      const meal = new Date().getHours() < 15 ? 'lunch' : 'dinner';
                      const res = await api('meal', { meal }, true);
                      if (res && (res.url || res.file)) {
                        await player.playUrl(audioUrlOf(res.url || res.file), {
                          targetId: 'meal:manual',
                          file: res.file,
                          text: res.text || '大肥鱼干饭提醒',
                        });
                      }
                      return { kind: 'ok', text: '已触发大肥鱼饭点提醒语音。' };
                    }),
                },
                '🍱 试听干饭提醒',
              ),
            ),
            h(
              'div',
              { className: 'jbx-grid-2x2' },
              h(
                'div',
                { className: 'jbx-toggle-tile' },
                h(
                  'div',
                  null,
                  h('div', { className: 'jbx-toggle-title' }, '自动朗读新回复'),
                  h('div', { className: 'jbx-toggle-sub' }, '助手回复完成后自动用默认音色朗读'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    'data-active': Boolean(cfg.autoRead) || undefined,
                    onClick: () => saveVoicePreference({ autoRead: !cfg.autoRead }),
                  },
                  cfg.autoRead ? '开启' : '关闭',
                ),
              ),
              h(
                'div',
                { className: 'jbx-toggle-tile' },
                h(
                  'div',
                  null,
                  h('div', { className: 'jbx-toggle-title' }, '朗读内容模式'),
                  h('div', { className: 'jbx-toggle-sub' }, '概要提取前 ~140 字；全文自动过滤代码'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    'data-active': cfg.readMode === 'full' || undefined,
                    onClick: () =>
                      saveVoicePreference({
                        readMode: cfg.readMode === 'summary' ? 'full' : 'summary',
                      }),
                  },
                  cfg.readMode === 'full' ? '完整全文' : '智能概要',
                ),
              ),
              h(
                'div',
                { className: 'jbx-toggle-tile' },
                h(
                  'div',
                  null,
                  h('div', { className: 'jbx-toggle-title' }, '心流语音陪伴'),
                  h('div', { className: 'jbx-toggle-sub' }, '深夜或遇到报错挫败时主动语音鼓励'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    'data-active': Boolean(cfg.companionEnabled) || undefined,
                    onClick: () =>
                      saveVoicePreference({ companionEnabled: !cfg.companionEnabled }),
                  },
                  cfg.companionEnabled ? '开启' : '关闭',
                ),
              ),
              h(
                'div',
                { className: 'jbx-toggle-tile' },
                h(
                  'div',
                  null,
                  h('div', { className: 'jbx-toggle-title' }, '饭点按时提醒'),
                  h('div', { className: 'jbx-toggle-sub' }, '12:00 / 18:00 忙工作时提醒干饭'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    'data-active': Boolean(cfg.mealReminder) || undefined,
                    onClick: () => saveVoicePreference({ mealReminder: !cfg.mealReminder }),
                  },
                  cfg.mealReminder ? '开启' : '关闭',
                ),
              ),
            ),
          ),

          /* 5. Package B: 音色工坊 Card */
          h(
            'div',
            { className: 'jbx-card' },
            h(
              'div',
              { className: 'jbx-row' },
              h('h2', null, '音色工坊 · 浏览 / 一句话设计 / 样本克隆'),
              h('span', { className: 'jbx-grow' }),
              h(
                'span',
                { className: 'jbx-chip' },
                `我的定制槽位 ${customVoiceCount} / ${(data && data.savedVoiceLimit) || 5}`,
              ),
            ),
            h(
              'div',
              { className: 'jbx-subtabs' },
              [
                ['library', '📚 音色库与槽位'],
                ['design', '✨ 一句话设计音色'],
                ['clone', '🎙️ 样本克隆音色'],
              ].map(([id, label]) =>
                h(
                  'button',
                  {
                    key: id,
                    type: 'button',
                    'data-active': workshopTab === id || undefined,
                    onClick: () => setWorkshopTab(id),
                  },
                  label,
                ),
              ),
            ),

            /* Sub-tab 1: 音色库与槽位 */
            workshopTab === 'library'
              ? h(
                  'div',
                  { style: { marginTop: 10 } },
                  h(
                    'div',
                    { className: 'jbx-row' },
                    h('input', {
                      type: 'text',
                      placeholder: '搜索音色名称或描述...',
                      value: voiceSearch,
                      onChange: e => setVoiceSearch(e.target.value),
                    }),
                    [
                      ['all', '全部'],
                      ['custom', '我的定制'],
                      ['public', '官方公共'],
                    ].map(([fKey, fLabel]) =>
                      h(
                        'button',
                        {
                          key: fKey,
                          type: 'button',
                          'data-mini': true,
                          'data-active': voiceFilter === fKey || undefined,
                          onClick: () => setVoiceFilter(fKey),
                        },
                        fLabel,
                      ),
                    ),
                  ),
                  h(
                    'div',
                    { className: 'jbx-voice-list' },
                    filteredVoices.length
                      ? filteredVoices.map(v => {
                          const isDefault = v.id === cfg.defaultVoiceId;
                          const isCustom = !isPublicVoice(v);
                          return h(
                            'div',
                            { key: v.id, className: 'jbx-voice-item' },
                            h(
                              'div',
                              { className: 'jbx-voice-meta' },
                              h(
                                'div',
                                { className: 'jbx-row', style: { gap: 6 } },
                                h('strong', null, v.name),
                                h(
                                  'span',
                                  {
                                    className: 'jbx-chip',
                                    'data-ok': isCustom || undefined,
                                  },
                                  isCustom
                                    ? `我的定制 · ${v.origin || 'custom'}`
                                    : `官方公共 · ${v.origin || 'preset'}`,
                                ),
                                v.is_favorited
                                  ? h('span', { className: 'jbx-chip', 'data-ok': true }, '★ 收藏')
                                  : null,
                                v.gender
                                  ? h('span', { className: 'jbx-muted' }, v.gender)
                                  : null,
                                isDefault
                                  ? h('span', { className: 'jbx-chip', 'data-ok': true }, '默认')
                                  : null,
                              ),
                              v.description
                                ? h(
                                    'div',
                                    { className: 'jbx-muted', style: { marginTop: 2 } },
                                    v.description,
                                  )
                                : null,
                            ),
                            h(
                              'div',
                              { className: 'jbx-row', style: { gap: 6 } },
                              h(
                                'button',
                                {
                                  type: 'button',
                                  'data-mini': true,
                                  onClick: () => previewVoiceSample(v.id),
                                },
                                '试听样音',
                              ),
                              h(
                                'button',
                                {
                                  type: 'button',
                                  'data-mini': true,
                                  'data-active': isDefault || undefined,
                                  disabled: isDefault,
                                  onClick: () => selectDefaultVoice(v.id, v.name),
                                },
                                isDefault ? '当前默认' : '设为默认',
                              ),
                              isCustom
                                ? h(
                                    'button',
                                    {
                                      type: 'button',
                                      'data-mini': true,
                                      'data-danger': true,
                                      disabled: Boolean(busy),
                                      onClick: () => deleteCustomVoice(v),
                                      title: '删除此自定义音色以释放槽位',
                                    },
                                    '删除',
                                  )
                                : null,
                            ),
                          );
                        })
                      : h(
                          'div',
                          { className: 'jbx-muted', style: { padding: '12px 4px' } },
                          '没有匹配的音色记录。',
                        ),
                  ),
                )
              : null,

            /* Sub-tab 2: 一句话设计音色 */
            workshopTab === 'design'
              ? h(
                  'div',
                  { style: { marginTop: 10 } },
                  h(
                    'div',
                    { className: 'jbx-row', style: { marginBottom: 6 } },
                    h('span', { className: 'jbx-muted' }, '灵感模板：'),
                    DESIGN_TEMPLATES.map(tpl =>
                      h(
                        'button',
                        {
                          key: tpl.label,
                          type: 'button',
                          'data-mini': true,
                          onClick: () => {
                            setDesignDesc(tpl.desc);
                            setDesignSaveName('大肥鱼·' + tpl.label);
                          },
                        },
                        tpl.label,
                      ),
                    ),
                  ),
                  h('textarea', {
                    value: designDesc,
                    onChange: e => setDesignDesc(e.target.value),
                    placeholder: '描述你想要的音色特征（3~500 字，如年龄感、声线冷暖、语速与情绪氛围）…',
                  }),
                  h(
                    'div',
                    { className: 'jbx-row', style: { marginTop: 8 } },
                    h('input', {
                      type: 'text',
                      value: designSampleText,
                      onChange: e => setDesignSampleText(e.target.value),
                      placeholder: '试听台词（可选，留空由系统自动生成）',
                    }),
                    h(
                      'button',
                      {
                        type: 'button',
                        'data-primary': true,
                        disabled: Boolean(busy) || designDesc.trim().length < 3,
                        onClick: generateDesignCandidates,
                      },
                      busy === 'design' ? '正在设计中…' : '生成 3 个候选音色',
                    ),
                  ),
                  designCandidates.length
                    ? h(
                        'div',
                        { className: 'jbx-cand-list' },
                        designCandidates.map((cand, idx) => {
                          const candUrl =
                            cand.url ||
                            `api/juzi.breeze.design_audio?id=${encodeURIComponent(cand.id)}`;
                          return h(
                            'label',
                            { key: cand.id || idx, className: 'jbx-cand-item' },
                            h('input', {
                              type: 'radio',
                              name: 'jbx-design-cand',
                              checked: selectedDesignId === cand.id,
                              onChange: () => setSelectedDesignId(cand.id),
                            }),
                            h(
                              'span',
                              { style: { fontWeight: 500 } },
                              `候选音色 #${idx + 1}`,
                            ),
                            typeof cand.duration === 'number'
                              ? h(
                                  'span',
                                  { className: 'jbx-muted jbx-mono' },
                                  `${cand.duration.toFixed(1)}s`,
                                )
                              : null,
                            h('span', { className: 'jbx-grow' }),
                            h(
                              'button',
                              {
                                type: 'button',
                                'data-mini': true,
                                onClick: e => {
                                  e.preventDefault();
                                  setSelectedDesignId(cand.id);
                                  player
                                    .playUrl(candUrl, {
                                      targetId: 'design:' + cand.id,
                                      label: `候选音色 #${idx + 1}`,
                                      text: `一句话设计候选 #${idx + 1}`,
                                    })
                                    .catch(err => setError(err.message));
                                },
                              },
                              '▶ 试听',
                            ),
                          );
                        }),
                        h(
                          'div',
                          { className: 'jbx-row', style: { marginTop: 6 } },
                          h('input', {
                            type: 'text',
                            value: designSaveName,
                            onChange: e => setDesignSaveName(e.target.value),
                            placeholder: '保存音色名称（如：大肥鱼·温柔姐姐）',
                          }),
                          h(
                            'label',
                            { className: 'jbx-row jbx-muted', style: { cursor: 'pointer' } },
                            h('input', {
                              type: 'checkbox',
                              checked: designSetDefault,
                              onChange: e => setDesignSetDefault(e.target.checked),
                            }),
                            '设为默认',
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              'data-primary': true,
                              disabled: Boolean(busy) || !selectedDesignId || !designSaveName.trim(),
                              onClick: saveDesignedVoice,
                            },
                            busy === 'design_save' ? '保存中…' : '保存到我的音色槽位',
                          ),
                        ),
                      )
                    : null,
                )
              : null,

            /* Sub-tab 3: 样本克隆音色 */
            workshopTab === 'clone'
              ? h(
                  'div',
                  { style: { marginTop: 10 } },
                  h(
                    'div',
                    { className: 'jbx-muted', style: { marginBottom: 8 } },
                    '上传 10~60 秒清晰人声样本（支持 .wav / .mp3 / .m4a / .ogg，大小 ≤ 5MB），即可一键克隆专属音色：',
                  ),
                  h(
                    'div',
                    { className: 'jbx-row' },
                    h('input', {
                      type: 'file',
                      accept: '.wav,.mp3,.m4a,.ogg,audio/*',
                      onChange: pickCloneFile,
                    }),
                    cloneFile
                      ? h(
                          'span',
                          { className: 'jbx-chip jbx-mono', 'data-ok': true },
                          `${cloneFile.name} (${Math.max(1, Math.round(cloneFile.size / 1024))} KB)`,
                        )
                      : null,
                  ),
                  h(
                    'div',
                    { className: 'jbx-row', style: { marginTop: 8 } },
                    h('input', {
                      type: 'text',
                      value: cloneName,
                      onChange: e => setCloneName(e.target.value),
                      placeholder: '新音色名称（如：大肥鱼（专属克隆））',
                    }),
                    h('input', {
                      type: 'text',
                      value: cloneDesc,
                      onChange: e => setCloneDesc(e.target.value),
                      placeholder: '音色备注（可选）',
                    }),
                  ),
                  h(
                    'div',
                    { className: 'jbx-row', style: { marginTop: 10 } },
                    h(
                      'label',
                      { className: 'jbx-row jbx-muted', style: { cursor: 'pointer' } },
                      h('input', {
                        type: 'checkbox',
                        checked: cloneDenoise,
                        onChange: e => setCloneDenoise(e.target.checked),
                      }),
                      '自动去除背景噪音 (denoise)',
                    ),
                    h(
                      'label',
                      { className: 'jbx-row jbx-muted', style: { cursor: 'pointer' } },
                      h('input', {
                        type: 'checkbox',
                        checked: cloneAutoSave,
                        onChange: e => setCloneAutoSave(e.target.checked),
                      }),
                      '克隆后立即保存到槽位 (autoSave)',
                    ),
                    h('span', { className: 'jbx-grow' }),
                    h(
                      'button',
                      {
                        type: 'button',
                        'data-primary': true,
                        disabled: Boolean(busy) || !cloneFile || !cloneName.trim(),
                        onClick: uploadAndCloneVoice,
                      },
                      busy === 'clone' ? '正在克隆中…' : '上传样本并克隆',
                    ),
                  ),
                )
              : null,
          ),

          notice
            ? h('div', { className: 'jbx-note', 'data-error': notice.kind === 'warn' }, notice.text)
            : null,
          error ? h('div', { className: 'jbx-note', 'data-error': true }, error) : null,

          h(
            'div',
            { className: 'jbx-foot' },
            '数据目录：$DSH_HOME/breeze · 登录态同步：推荐在 Chrome 加载 extensions/breeze-cookie-sync 扩展（每 6 小时自动推送至 127.0.0.1:18766），或点击上方「粘贴 Cookie」直接导入 Cookie-Editor JSON；每日 08:00 重置后宿主自动通过 HTTP 静默领取积分。',
          ),
        );
      }

      /* -------- Register DSH Slots -------- */
      ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: ID }, BreezeView));
      try {
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({ name: 'shell.overlay', id: ID + '-notify', order: 90 }, Notifier),
        );
      } catch {
        /* 没有 overlay 插槽时只影响通知，不影响面板 */
      }
      ctx.slots.inject('sidebar.panellist', () => {
        function SidebarIcon(props) {
          const size = props && typeof props.size === 'number' ? props.size : 18;
          const active = Boolean(props && props.active);
          return h(Icon, { size, active });
        }
        return ctx.slots.register(
          { name: 'sidebar.panellist', id: ID, order: 62, label: () => '大肥鱼-语音' },
          SidebarIcon,
        );
      });
      ctx.slots.inject('conversation.chat.assistant-actions', () =>
        ctx.slots.register(
          {
            name: 'conversation.chat.assistant-actions',
            id: 'juzi-breeze-read-action',
            order: 20,
          },
          AssistantReadAction,
        ),
      );
      ctx.slots.inject('conversation.input.right', () =>
        ctx.slots.register(
          {
            name: 'conversation.input.right',
            id: 'juzi-breeze-voice-trigger',
            order: 20,
          },
          ComposerVoiceTrigger,
        ),
      );
      ctx.slots.inject('conversation.input.dock', () =>
        ctx.slots.register(
          {
            name: 'conversation.input.dock',
            id: 'juzi-breeze-composer-bar',
            order: 20,
          },
          ComposerVoiceBar,
        ),
      );
      try {
        ctx.slots.inject('plugins.bundle.config', () =>
          ctx.slots.register({ name: 'plugins.bundle.config', key: ID }, PluginBundleConfig),
        );
      } catch {
        /* 宿主页尚未提供 plugins.bundle.config 插槽时静默跳过 */
      }
    }

    return { inject: ['slots', 'layout'], apply };
  },
});
