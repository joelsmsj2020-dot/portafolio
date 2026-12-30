/* Identificadores públicos de medición: completar antes de publicar. */
(() => {
  'use strict';
  const GA_ID = '';
  const CLARITY_ID = '';
  const gaConfigured = /^G-[A-Z0-9]+$/.test(GA_ID);
  const clarityConfigured = /^[a-z0-9]+$/i.test(CLARITY_ID);
  if (!gaConfigured && !clarityConfigured) return;
  const key = 'jp_analytics_consent_v1';
  const read = () => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (value) => { try { localStorage.setItem(key, value); } catch {} };
  let active = false;
  let choice = read();
  const script = (src) => {
    const el = document.createElement('script');
    el.async = true; el.src = src; document.head.append(el);
  };
  // Do not load third-party code or collect analytics until affirmative choice.
  function start() {
    if (active) return;
    active = true;
    if (gaConfigured) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function(){ window.dataLayer.push(arguments); };
      window.gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      window.gtag('js',new Date());
      window.gtag('config',GA_ID,{allow_google_signals:false,allow_ad_personalization_signals:false});
      script('https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(GA_ID));
    }
    if (clarityConfigured) {
      window.clarity = window.clarity || function(){ (window.clarity.q=window.clarity.q||[]).push(arguments); };
      window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'granted'});
      script('https://www.clarity.ms/tag/'+encodeURIComponent(CLARITY_ID));
    }
  }
  function track(name, params = {}) {
    if (!active || choice !== 'accepted') return;
    if (gaConfigured) window.gtag('event',name,{...params,send_to:GA_ID,transport_type:'beacon'});
    if (clarityConfigured) window.clarity('event',name);
  }
  function stop() {
    if (gaConfigured && window.gtag) {
      window['ga-disable-'+GA_ID] = true;
      window.gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    }
    if (clarityConfigured && window.clarity) window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'denied'});
    // Clear first-party analytics cookies accessible on this origin. Reload stops loaded scripts.
    const domains = ['',location.hostname,'.'+location.hostname];
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (!/^(_ga(?:_|$)|_clck$|_clsk$)/.test(name)) continue;
      for (const domain of domains) document.cookie = name+'=; Max-Age=0; path=/'+(domain?'; domain='+domain:'');
    }
    active = false;
  }
  const panel = document.createElement('section');
  panel.setAttribute('aria-label','Preferencias de analítica');
  panel.hidden = true;
  panel.className = 'analytics-consent';
  const services = [gaConfigured?'Google Analytics':null,clarityConfigured?'Microsoft Clarity':null].filter(Boolean);
  panel.innerHTML = '<p><strong>Preferencias de privacidad</strong></p><p>Con tu permiso, utilizo '+services.join(' y ')+' para entender las visitas y mejorar el portafolio. '+(clarityConfigured?'Esto puede incluir interacciones y grabaciones de navegación con campos sensibles enmascarados según la configuración del servicio. ':'')+'Puedes rechazarlo sin afectar el sitio. <a href="./privacidad.html">Más información</a>.</p><div class="analytics-actions"><button type="button" data-choice="rejected">Rechazar</button><button type="button" data-choice="accepted">Aceptar analítica</button></div>';
  document.body.append(panel);
  const link = document.createElement('button');
  link.type='button'; link.className='analytics-settings'; link.textContent='Preferencias de privacidad';
  link.addEventListener('click',()=>{panel.hidden=!panel.hidden;if(!panel.hidden)panel.querySelector('button').focus();});
  (document.querySelector('footer')||document.querySelector('main')||document.body).append(link);
  panel.addEventListener('click',(e)=>{
    const button=e.target.closest('button[data-choice]');
    if(!button)return;
    const next=button.dataset.choice;
    const wasActive=active;
    choice=next; save(choice); panel.hidden=true;
    if(choice==='accepted')start();
    else if(wasActive){stop();location.reload();}
    link.focus();
  });
  if(choice==='accepted')start();
  else if(choice!=='rejected')panel.hidden=false;
  // Track intentional opens separately from hover autoplay.
  const dialog=document.querySelector('.project-dialog');
  const player=dialog?.querySelector('video');
  let project=null, played=false, marks=new Set();
  for(const card of document.querySelectorAll('.project-card')){
    const item=card.querySelector('.project-play');
    const projectId=item?.getAttribute('href')?.split('/').pop()?.replace(/\.mp4$/i,'');
    const title=card.querySelector('h4')?.textContent?.trim();
    if(!projectId||!title)continue;
    const data={project_id:projectId,project_title:title,project_format:card.closest('.vertical-grid')?'vertical':'horizontal'};
    item.addEventListener('click',()=>{
      project=data;played=false;marks=new Set();
      track('project_open',data);
    },true);
    card.querySelector('.preview-toggle')?.addEventListener('click',()=>{
      if(card.querySelector('video')?.paused)track('project_preview_click',data);
    },true);
  }
  if(player){
    player.addEventListener('playing',()=>{
      if(!project||played)return;played=true;track('project_video_start',project);
    });
    player.addEventListener('timeupdate',()=>{
      if(!project||!played||!Number.isFinite(player.duration)||!player.duration)return;
      const progress=100*player.currentTime/player.duration;
      for(const pct of [25,50,75])if(progress>=pct&&!marks.has(pct)){marks.add(pct);track('project_video_progress',{...project,video_percent:pct});}
    });
    player.addEventListener('ended',()=>{if(project)track('project_video_complete',project);});
    dialog.addEventListener('close',()=>{project=null;played=false;marks=new Set();});
  }
  for(const a of document.querySelectorAll('.contact-links a')){
    const href=a.getAttribute('href')||'';
    const method=href.startsWith('mailto:')?'email':href.includes('wa.me/')?'whatsapp':href.includes('instagram.com/')?'instagram':null;
    if(method)a.addEventListener('click',()=>track('contact_click',{contact_method:method}));
  }
})();