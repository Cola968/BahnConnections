"use client";
import { useEffect, useEffectEvent, useRef } from "react";

const LINK_KEYS=["station","from","to","at","arrive","changes","buffer","bike","stepfree","modes"];
const withoutLink=()=>{const url=new URL(window.location.href);for(const key of LINK_KEYS)url.searchParams.delete(key);return url.href;};

/** One owned history entry per panel; preserve the router's state across reload. */
export function usePanelHistory(open:boolean,onClose:()=>void,ready:boolean) {
  const owned=useRef<string|null>(null);
  const closing=useRef(false);
  const initialized=useRef(false);
  const wasOpen=useRef(false);
  const close=useEffectEvent(onClose);
  useEffect(()=>{
    const pop=()=>{
      const dismissed=Boolean(owned.current&&window.history.state?.bahnConnectionsPanel!==owned.current);
      if(closing.current||dismissed){
        closing.current=false;
        // Also clean entries created before this version, whose underlying URL
        // could still contain the shared station or journey.
        window.history.replaceState(window.history.state,"",withoutLink());
      }
      if(dismissed){owned.current=null;close();}
    };
    window.addEventListener("popstate",pop);
    return()=>window.removeEventListener("popstate",pop);
  },[]);
  useEffect(()=>{
    if(!ready)return;
    const justClosed=wasOpen.current&&!open;
    wasOpen.current=open;
    if(!initialized.current){
      initialized.current=true;
      const existing=window.history.state?.bahnConnectionsPanel;
      if(open&&typeof existing==="string"){owned.current=existing;return;}
      if(existing){
        const state={...window.history.state};delete state.bahnConnectionsPanel;
        window.history.replaceState(state,"",window.location.href);
      }
      // The view the app starts with is home, so Back leaves the app from there.
      // A shared link gets its own entry instead, so closing it also clears the address.
      if(open&&withoutLink()===window.location.href)return;
    }
    if(open&&!owned.current){
      const token=window.crypto.randomUUID();
      try {
        const panelUrl=window.location.href;
        // Back/close must return to the map even when arriving through a shared link.
        const mapUrl=withoutLink();
        if(mapUrl!==panelUrl)window.history.replaceState(window.history.state,"",mapUrl);
        window.history.pushState({...window.history.state,bahnConnectionsPanel:token},"",panelUrl);
        owned.current=token;
      }
      catch { /* Retain normal browser behaviour if history is unavailable. */ }
    }else if(!open&&owned.current){
      const token=owned.current;owned.current=null;
      if(window.history.state?.bahnConnectionsPanel===token){closing.current=true;window.history.back();}
    }else if(justClosed&&withoutLink()!==window.location.href){
      window.history.replaceState(window.history.state,"",withoutLink());
    }
  },[open,ready]);
}
