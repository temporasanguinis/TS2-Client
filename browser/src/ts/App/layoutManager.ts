import { isNumeric, type } from "jquery";
import { CommandInput } from "./commandInput";
import { CustomWin } from "./windows/customWindow";
import { EventHook } from "../Core/event";
import { JsScript, colorize, EvtScriptEmitPrint, EvtScriptEvent, ScripEventTypes, API, EvtScriptEmitError } from "../Scripting/jsScript";
import { Button, Messagebox, messagebox } from "./messagebox";
import { Profile, ProfileManager } from "./profileManager";
import { denyClientVersion, escapeRegExp, getVersionNumbers, isAlphaNumeric, isTrue, parseScriptVariableAndParameters, rawToHtml, throttle } from "../Core/util";
import { WindowDefinition } from "./windowManager";
import { parseColorToken } from "../Core/color";
import { AppInfo } from "../appInfo";


export let LayoutVersion = 1;

export enum PanelPosition {
    Floating = 0,
    PaneTopLeft = 1,
    PaneTopRight = 2,
    PaneRightTop = 3,
    PaneRightBottom = 4,
    PaneBottomLeft = 5,
    PaneBottomRight = 6,
    PaneLeftTop = 7,
    PaneLeftBottom = 8
}

export interface LayoutDefinition {
    version: number;
    customized: boolean;
    color?: string;
    background?: string;
    panes: DockPane[];
    items: Control[];
    requiresClientMajor: number,
    requiresClientMinor: number,
    requiresClientRevision: number,
}

export interface DockPane {
    id:string;
    position: PanelPosition;
    w?:number;
    h?:number;
    background?:string;
    width?:string;
    height?:string;
    autoexpand?:boolean;
    items?: Control[];
}

export enum ControlType {
    Button,
    Panel,
    Window,
    DropDownButton,
    Tabs
}

export enum Position {
    Relative,
    Absolute,
    Fill
}

export enum Direction {
    None,
    Left,
    Right,
    Top,
    Down
}

export interface Control {
    type:ControlType;
    position?:Position;
    id?:string;
    parent?:string;
    visible?:string;
    blink?:string;
    x?:number;
    y?:number;
    w?:number;
    h?:number;
    style?:string;
    css?:string;
    cssClass?:string;
    color?: string;
    background?:string;
    paneId:string;
    stack?:Direction;
    content:string;
    commands?:string;
    checkbox?:string;
    gauge?:string,
    is_script?:boolean;
    tooltip?:string;
    items?: Control[];
}

export let populateItemsInPanes = (layout:LayoutDefinition) => {
    let child: Control;
    while ((child = layout.items.find(i => i.parent))) {
        let parentControl = layout.items.find(i => i.id == child.parent)
        if (!parentControl) {
            throw new Error("Missing parent for control " + child.id)
        }
        if (!parentControl.items) {
            parentControl.items = []
        }
        parentControl.items.push(child)
        child.parent = null
        child.paneId = null
        let index = layout.items.indexOf(child)
        if (index > -1) {
            layout.items.splice(index, 1)
        }
    }
    while ((child = layout.items.find(i => i.paneId))) {
        let pane = layout.panes.find(p => p.id == child.paneId)
        if (!pane) {
            throw new Error("Missing pane for control " + child.id)
        }
        if (!pane.items) {
            pane.items = []
        }
        pane.items.push(child)
        child.paneId = null
        let index = layout.items.indexOf(child)
        if (index > -1) {
            layout.items.splice(index, 1)
        }
    }
}

export class LayoutManager {
    
    askingUser: Profile;
    
    private collectDockingPositions(items: Control[], window: string, out: Control[]) {
        if (!items) return;
        for (const c of items) {
            if (c.type == ControlType.Window && (c.content == window || !window)) {
                out.push(c);
            }
            if (c.items?.length) {
                this.collectDockingPositions(c.items, window, out);
            }
        }
    }

    findDockingPositions(window: string):Control[] {
        let ret: Control[] = [];
        let l = this.getCurrent();
        if (l && l.panes) {
            for (const p of l.panes) {
                this.collectDockingPositions(p.items || [], window, ret);
            }
        }
        return ret;
    }

    isDockingVisible(c:Control) {
        let ret = true
        if (c.visible) this.checkExpression(c, c.visible, (ui, res) => {
            ret = res
        })
        return ret
    }

    public EvtEmitLayoutChanged = new EventHook<LayoutDefinition>();
    public onlineBaseLayout:LayoutDefinition;
    public layout:LayoutDefinition;
    public scripts = new Map<number, Function>();
    public controls = new Map<Control, JQuery>();
    public parents = new Map<string, JQuery>();
    public variableChangedMap = new Map<string, Control[]>();
    public variableStyleChangedMap = new Map<string, Control[]>();
    public changedVariables = new Set<string>();
    // Hero portrait dynamic damage states (100-81%, 80-61%, 60-31%, 30-0%) & selective hit flash
    private static heroPortraitPreloaded = new Set<string>();
    private heroPortraitBase: string | null = null;
    private heroPortraitIsStatic: boolean = false;
    private heroPortraitLastClass: string = "";
    private heroPortraitStage: number = 0;
    private heroPortraitLastHp: number | null = null;
    private heroPortraitHitActive: boolean = false;
    private heroPortraitHitTimer: any = null;
    private heroPortraitLastHitAt: number = 0;
    // Day/Night, True Sight, Pitch-Dark, Weather & Biome Ambient FX for rpg_area_scene
    private areaDayPhase: string = "giorno";
    private areaLisGlow: boolean = false;
    private areaWeather: string = "sereno";
    private areaPitchDark: boolean = false;
    private areaAmbientOverride: string | null = null;
    private areaSeason: string = "none";
    private areaStatus: string | null = null;
    private areaWeatherRaf: number | null = null;
    private areaWeatherMode: string = "sereno";
    private areaAmbientMode: string = "none";
    private areaSeasonMode: string = "none";
    private areaWeatherParticles: any[] = [];
    private areaAmbientParticles: any[] = [];
    private areaSeasonParticles: any[] = [];
    private areaBirds: any[] = [];
    private areaNextBirdAt: number = 0;
    private areaLightningAlpha: number = 0;
    private areaNextLightningAt: number = 0;
    private hpLastPct: number = 100;
    //public controlContentMap = new Map<Control, string>();

    private defaultPanes = [
        {position: PanelPosition.PaneTopLeft, id: "row-top-left"},
        {position: PanelPosition.PaneTopRight, id: "row-top-right"},
        {position: PanelPosition.PaneRightTop, id: "column-right-top"},
        {position: PanelPosition.PaneRightBottom, id: "column-right-bottom"},
        {position: PanelPosition.PaneBottomLeft, id: "row-bottom-left"},
        {position: PanelPosition.PaneBottomRight, id: "row-bottom-right"},
        {position: PanelPosition.PaneLeftTop, id: "column-left-top"},
        {position: PanelPosition.PaneLeftBottom, id: "column-left-bottom"},
    ];

    public static isMedievalTheme(): boolean {
        if (document.body.classList.contains("theme-medieval")) return true;
        const savedStyle = localStorage.getItem("theme_style");
        if (savedStyle !== null) return savedStyle === "theme-medieval";
        return !localStorage.getItem("theme_name");
    }

    public static getBaseLayoutUrl(): string {
        return LayoutManager.isMedievalTheme() ? "./layout-medieval.json" : "./layout-classic.json";
    }

    private static isMedievalLayoutDef(layout: LayoutDefinition): boolean {
        if (!layout) return false;
        try {
            const raw = JSON.stringify(layout);
            return raw.indexOf("rpg-hero-card") !== -1
                || raw.indexOf("rpg-area-box") !== -1
                || raw.indexOf("rpg-gear-box") !== -1;
        } catch {
            return false;
        }
    }

    constructor(private profileManager:ProfileManager, private scripting:JsScript, private cmdInput:CommandInput) {
        this.onVariableChanged = throttle(this.onVariableChanged, 333, this) as any;
        (window as any)._tsPortraitHitFlash = (opts?: { durationMs?: number; force?: boolean }) => {
            this.triggerHeroPortraitHitFlash(opts);
        };
        (window as any)._tsRefreshPortraitDamage = () => {
            this.updateHeroPortraitDamageState(false);
        };
        (window as any)._tsSetDayPhase = (phase: string, opts?: { lis?: boolean }) => {
            this.setAreaDayPhase(phase, opts);
        };
        (window as any)._tsSetWeather = (weather: string) => {
            this.setAreaWeather(weather);
        };
        (window as any)._tsSetPitchDark = (dark: boolean) => {
            this.areaPitchDark = !!dark;
            this.applyAreaAtmosphere();
        };
        (window as any)._tsSetAmbientBiome = (biome: string | null) => {
            this.areaAmbientOverride = biome;
            this.applyAreaAtmosphere();
        };
        (window as any)._tsSetSeason = (season: string) => {
            this.setAreaSeason(season);
        };
        (window as any)._tsSetAreaStatus = (status: string | null) => {
            this.setAreaStatus(status);
        };
        (window as any)._tsSyncMudHour = (hour: number) => {
            const h = Number(hour);
            if (!Number.isFinite(h)) return;
            if (h >= 5 && h <= 6) this.setAreaDayPhase("alba", { lis: false });
            else if (h >= 7 && h <= 17) this.setAreaDayPhase("giorno", { lis: false });
            else if (h === 18) this.setAreaDayPhase("tramonto", { lis: false });
            else this.setAreaDayPhase("notte");
        };
            
        (async () => {
                const layoutUrl = LayoutManager.getBaseLayoutUrl();
                try {
                    this.onlineBaseLayout = await $.ajax(
                    {
                        url: layoutUrl + "?rnd=" + Math.random(),
                        headers: {
                            "Pragma": "no-cache",
                            "Expires": -1,
                            "Cache-Control": "no-cache"
                        }
                    });
                } catch {
                    this.onlineBaseLayout = await $.ajax(
                    {
                        url: "./baseLayout.json?rnd=" + Math.random(),
                        headers: {
                            "Pragma": "no-cache",
                            "Expires": -1,
                            "Cache-Control": "no-cache"
                        }
                    });
                }
                console.log("New base layout (" + layoutUrl + "): " + this.onlineBaseLayout?.version + " items: " + this.onlineBaseLayout?.items?.length)
                if (this.onlineBaseLayout) {
                    this.onlineBaseLayout.customized = false
                }
                const cp = this.profileManager?.getCurrent();
                if (cp) {
                    const prof = this.profileManager.getProfile(cp);
                    if (prof && prof.useLayout && prof.layout && this.askingUser != prof) {
                        this.checkNewerLayoutExists(prof);
                    }
                }
            }
        )();
        
        profileManager?.evtProfileChanged.handle(async (ev:{[k: string]: any})=>{
            this.profileConnected()
        });
        if (profileManager) this.deleteLayout();
        if (profileManager) this.load();
        
    }

    handleEvent = (e:{event:ScripEventTypes, condition:string, value:any}) => {
        if (e.event != ScripEventTypes.VariableChanged ||
            !this.changedVariables)
            return;
        this.changedVariables.add(e.condition)
        this.onVariableChanged()
    }

    public onVariableChanged() {
        this.createScriptThis()
        let ctrls:Control[];
        const changes = [...this.changedVariables]
        this.changedVariables.clear()
        for (const variableName of changes) {
            if (ctrls=this.variableChangedMap.get(variableName)) {
                for (const c of ctrls) {      
                    this.RefreshControl(c);
                }
            }
            if (ctrls=this.variableStyleChangedMap.get(variableName)) {
                for (const c of ctrls) {
                    this.ApplyStyles(c);
                }
            }
        }
        if (changes.includes("TSHp") || changes.includes("TSMaxHp") || changes.includes("heroPortrait") || changes.includes("TSSpells")) {
            this.updateHeroPortraitDamageState(changes.includes("TSHp"));
        }
        if (changes.includes("TSRoom")) {
            this.areaPitchDark = false;
        }
        if (changes.includes("TSSettore") || changes.includes("TSRoom") || changes.includes("TSSpells") || changes.includes("areaLabel")) {
            this.applyAreaAtmosphere();
        }
    }

    public setAreaDayPhase(phase: string, opts?: { lis?: boolean }) {
        if (phase === "alba" || phase === "giorno" || phase === "tramonto" || phase === "notte") {
            this.areaDayPhase = phase;
        }
        if (opts && typeof opts.lis === "boolean") {
            this.areaLisGlow = opts.lis;
        } else if (phase === "giorno" || phase === "alba") {
            this.areaLisGlow = false;
        }
        this.applyAreaAtmosphere();
    }

    public setAreaWeather(weather: string) {
        const allowed = ["sereno", "nuvoloso", "pioggia", "temporale", "neve", "bufera", "sabbia"];
        if (allowed.indexOf(weather) !== -1) {
            this.areaWeather = weather;
            this.applyAreaAtmosphere();
        }
    }

    public setAreaSeason(season: string) {
        const s = (season || "none").toLowerCase();
        if (s === "primavera" || s === "autunno" || s === "none") {
            this.areaSeason = s;
            this.applyAreaAtmosphere();
        }
    }

    public setAreaStatus(status: string | null) {
        const allowed = ["sleep", "sleep_magic", "unconscious", "stunned", "blind", "paralyzed", "charmed"];
        if (!status || status === "none" || status === "normale") {
            this.areaStatus = null;
        } else if (allowed.indexOf(status) !== -1) {
            this.areaStatus = status;
        }
        this.applyAreaAtmosphere();
    }

    private detectAreaBiome(label: string, isIndoor: boolean): string {
        if (this.areaAmbientOverride !== null) return this.areaAmbientOverride;
        const s = (label || "").toLowerCase();
        if (/vulcan|lava|infern|abiss|fucin|forgia|braci|fiamme/.test(s)) return "brace";
        if (/ghiacci|artico|tundra|neve|polo|gelo|ghiacciaio/.test(s)) return "gelo";
        if (/deserto|sabbia|dune|oasi|sahara/.test(s)) return "calore";
        if (/mare|oceano|atlantid|spiaggia|costa|fondal|corall|porto|molo/.test(s)) return "mare";
        if (/cripta|cimiter|tomba|catacomb|necropoli|ossario|mausoleo|sepolcr/.test(s)) return "cripta";
        if (/sottosuolo|drow|underdark|cavern|grotta|miniera|sotterrane/.test(s)) return "sottosuolo";
        if (/giungl|palud|stagno|foresta|bosco|morrowindl|selva/.test(s)) return "giungla";
        if (!isIndoor && (this.areaDayPhase === "giorno" || this.areaDayPhase === "alba")) return "uccelli";
        return "none";
    }

    public applyAreaAtmosphere() {
        const box = document.querySelector('[data-ctrl-id="rpg_area_scene"]') as HTMLElement | null;
        if (!box) return;
        const sthis = this.getScriptThis();
        const sector = String((sthis && sthis["TSSettore"] !== undefined) ? sthis["TSSettore"] : (this.scripting?.getVariableValue("TSSettore") || ""));
        const spells = String((sthis && sthis["TSSpells"] !== undefined) ? sthis["TSSpells"] : (this.scripting?.getVariableValue("TSSpells") || ""));
        const areaLbl = String((sthis && sthis["areaLabel"] !== undefined) ? sthis["areaLabel"] : (this.scripting?.getVariableValue("areaLabel") || ""));
        const isIndoor = sector.toLowerCase() === "chiuso";
        const hasTrueSight = spells.indexOf("T") !== -1 || spells.indexOf("O") !== -1;
        const biome = this.detectAreaBiome(areaLbl, isIndoor);
        const effWeather = isIndoor ? "sereno" : this.areaWeather;
        const effSeason = isIndoor ? "none" : this.areaSeason;

        box.dataset.phase = this.areaDayPhase;
        box.dataset.indoor = isIndoor ? "1" : "0";
        box.dataset.lis = (this.areaLisGlow && !isIndoor) ? "1" : "0";
        box.dataset.truesight = hasTrueSight ? "1" : "0";
        box.dataset.pitchdark = this.areaPitchDark ? "1" : "0";
        box.dataset.weather = effWeather;
        box.dataset.biome = biome;
        box.dataset.season = effSeason;
        box.dataset.status = this.areaStatus || "none";

        let overlay = box.querySelector(".ts-area-atmo") as HTMLElement | null;
        if (!overlay) {
            overlay = document.createElement("div");
            overlay.className = "ts-area-atmo";
            box.appendChild(overlay);
        }
        let statusImg = box.querySelector("img.ts-area-status-img") as HTMLImageElement | null;
        const statusImgMap: { [k: string]: string } = {
            sleep: isIndoor ? "images/rpg/areas/status_sleep_indoor.jpg" : "images/rpg/areas/status_sleep_outdoor.jpg",
            sleep_magic: "images/rpg/areas/status_sleep_magic.jpg",
            unconscious: "images/rpg/areas/status_unconscious.jpg",
            stunned: "images/rpg/areas/status_stunned.jpg",
            blind: "images/rpg/areas/status_blind.jpg",
            paralyzed: "images/rpg/areas/status_paralyzed.jpg",
            charmed: "images/rpg/areas/status_charmed.jpg"
        };
        const targetStatusSrc = this.areaStatus ? statusImgMap[this.areaStatus] : null;
        if (targetStatusSrc) {
            if (!statusImg) {
                statusImg = document.createElement("img");
                statusImg.className = "ts-area-status-img";
                statusImg.alt = "";
                box.appendChild(statusImg);
            }
            if (statusImg.getAttribute("src") !== targetStatusSrc) {
                statusImg.src = targetStatusSrc;
            }
            statusImg.classList.add("is-active");
        } else if (statusImg) {
            statusImg.classList.remove("is-active");
        }

        let wLayer = box.querySelector(".ts-area-weather") as HTMLElement | null;
        if (wLayer) wLayer.remove();
        this.syncAreaWeatherCanvas(box, effWeather, biome, effSeason);

        let badge = box.querySelector(".ts-area-time-badge") as HTMLElement | null;
        if (!badge) {
            badge = document.createElement("div");
            badge.className = "ts-area-time-badge";
            box.appendChild(badge);
        }
        const statusLabels: { [k: string]: string } = {
            sleep:       isIndoor ? "💤 Riposo (Locanda)" : "💤 Riposo (Campo)",
            sleep_magic: "🌙 Sonno Magico",
            unconscious: "💀 Svenuto",
            stunned:     "💫 Stordito",
            blind:       "🙈 Cieco",
            paralyzed:   "🧊 Paralizzato",
            charmed:     "💜 Ammaliato"
        };
        const phaseLabels: { [k: string]: string } = {
            alba:     "🌅 Alba",
            giorno:   "☀️ Giorno",
            tramonto: isIndoor ? "🏮 Lanterne" : "🌇 Tramonto",
            notte:    isIndoor ? "🏮 Lanterne" : (hasTrueSight ? "👁️ Notte (TS)" : (this.areaLisGlow ? "✨ Notte (Lis)" : "🌙 Notte"))
        };
        const weatherIcons: { [k: string]: string } = {
            nuvoloso:  " · ☁️",
            pioggia:   " · 🌧️",
            temporale: " · ⛈️",
            neve:      " · ❄️",
            bufera:    " · 🌨️",
            sabbia:    " · 🌪️"
        };
        if (this.areaStatus && statusLabels[this.areaStatus]) {
            badge.textContent = statusLabels[this.areaStatus];
        } else if (this.areaPitchDark) {
            badge.textContent = "🌑 Buio pesto";
        } else {
            const wSuffix = (!isIndoor && weatherIcons[this.areaWeather]) ? weatherIcons[this.areaWeather] : "";
            badge.textContent = (phaseLabels[this.areaDayPhase] || "☀️ Giorno") + wSuffix;
        }
    }

    private stopAreaWeatherCanvas() {
        if (this.areaWeatherRaf !== null) {
            cancelAnimationFrame(this.areaWeatherRaf);
            this.areaWeatherRaf = null;
        }
        this.areaWeatherMode = "sereno";
        this.areaAmbientMode = "none";
        this.areaSeasonMode = "none";
    }

    private drawSoftEllipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, colorInner: string, colorOuter: string) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, colorInner);
        g.addColorStop(0.55, colorInner.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * 0.45).toFixed(3) + ")"));
        g.addColorStop(1, colorOuter);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    private syncAreaWeatherCanvas(box: HTMLElement, mode: string, biome: string, season: string = "none") {
        let cv = box.querySelector("canvas.ts-area-weather-cv") as HTMLCanvasElement | null;
        if (mode === "sereno" && biome === "none" && season === "none") {
            this.stopAreaWeatherCanvas();
            if (cv) cv.style.opacity = "0";
            return;
        }
        if (!cv) {
            cv = document.createElement("canvas");
            cv.className = "ts-area-weather-cv";
            cv.width = 320;
            cv.height = 180;
            box.appendChild(cv);
        }
        cv.style.opacity = "1";
        if (this.areaWeatherMode === mode && this.areaAmbientMode === biome && this.areaSeasonMode === season && this.areaWeatherRaf !== null) return;

        this.stopAreaWeatherCanvas();
        this.areaWeatherMode = mode;
        this.areaAmbientMode = biome;
        this.areaSeasonMode = season;
        const W = cv.width, H = cv.height;
        const rnd = (a: number, b: number) => a + Math.random() * (b - a);

        // Particelle Meteo
        const parts: any[] = [];
        if (mode === "pioggia" || mode === "temporale") {
            const count = mode === "temporale" ? 95 : 58;
            for (let i = 0; i < count; i++) {
                const depth = rnd(0.35, 1.0);
                parts.push({
                    x: rnd(-40, W + 40), y: rnd(-H, H),
                    len: (mode === "temporale" ? 13 : 9) * depth + rnd(2, 6),
                    vy: (mode === "temporale" ? 7.2 : 5.0) * depth + rnd(0.5, 1.8),
                    vx: (mode === "temporale" ? -2.4 : -1.1) * depth,
                    alpha: (mode === "temporale" ? 0.34 : 0.24) * depth,
                    width: depth > 0.78 ? 1.15 : 0.75
                });
            }
            this.areaLightningAlpha = 0;
            this.areaNextLightningAt = performance.now() + rnd(2200, 6500);
        } else if (mode === "neve" || mode === "bufera") {
            const count = mode === "bufera" ? 115 : 65;
            for (let i = 0; i < count; i++) {
                const depth = rnd(0.35, 1.0);
                parts.push({
                    x: rnd(0, W), y: rnd(0, H),
                    r: rnd(0.9, mode === "bufera" ? 2.9 : 2.4) * depth,
                    vx: mode === "bufera" ? rnd(-3.6, -1.6) * depth : 0,
                    vy: (mode === "bufera" ? rnd(1.4, 3.0) : rnd(0.28, 0.85)) * depth,
                    driftAmp: mode === "bufera" ? rnd(0.3, 0.8) : rnd(0.25, 0.75),
                    driftFreq: rnd(0.0008, 0.0024),
                    phase: rnd(0, Math.PI * 2),
                    alpha: rnd(0.35, 0.85) * depth
                });
            }
        } else if (mode === "sabbia") {
            for (let i = 0; i < 70; i++) {
                const depth = rnd(0.3, 1.0);
                parts.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(0.7, 1.8) * depth, vx: rnd(2.0, 4.8) * depth, vy: rnd(-0.2, 0.35), alpha: rnd(0.16, 0.42) * depth });
            }
            for (let i = 0; i < 4; i++) {
                parts.push({ cloud: true, x: rnd(-100, W), y: rnd(30, H - 20), rx: rnd(85, 145), ry: rnd(28, 48), vx: rnd(0.35, 0.85), alpha: rnd(0.07, 0.13) });
            }
        } else if (mode === "nuvoloso") {
            for (let i = 0; i < 4; i++) {
                parts.push({ cloud: true, x: rnd(-90, W + 40), y: rnd(12, H * 0.42), rx: rnd(80, 140), ry: rnd(24, 42), vx: rnd(0.07, 0.18), alpha: rnd(0.09, 0.16) });
            }
        }
        this.areaWeatherParticles = parts;

        // Particelle Bioma / Ambiente
        const amb: any[] = [];
        this.areaBirds = [];
        this.areaNextBirdAt = performance.now() + rnd(3000, 9000);
        if (biome === "calore") {
            for (let i = 0; i < 5; i++) {
                amb.push({ cloud: true, x: rnd(20, W - 20), y: rnd(H * 0.65, H + 15), rx: rnd(60, 110), ry: rnd(18, 32), vy: rnd(-0.22, -0.45), phase: rnd(0, 6.28), alpha: rnd(0.05, 0.11) });
            }
        } else if (biome === "giungla") {
            for (let i = 0; i < 18; i++) {
                amb.push({ x: rnd(10, W - 10), y: rnd(25, H - 15), r: rnd(0.9, 1.9), vx: rnd(-0.22, 0.22), vy: rnd(-0.18, 0.14), phase: rnd(0, 6.28), freq: rnd(0.002, 0.005), glow: Math.random() < 0.55 });
            }
            for (let i = 0; i < 3; i++) {
                amb.push({ mist: true, x: rnd(-60, W), y: rnd(H * 0.72, H), rx: rnd(90, 150), ry: rnd(24, 40), vx: rnd(0.06, 0.14), alpha: rnd(0.06, 0.12) });
            }
        } else if (biome === "gelo") {
            for (let i = 0; i < 24; i++) {
                amb.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(0.8, 1.8), vy: rnd(0.08, 0.22), phase: rnd(0, 6.28), alpha: rnd(0.22, 0.55) });
            }
        } else if (biome === "brace") {
            for (let i = 0; i < 26; i++) {
                amb.push({ ember: true, x: rnd(10, W - 10), y: rnd(H * 0.4, H + 10), r: rnd(0.8, 2.0), vy: rnd(-0.45, -1.1), phase: rnd(0, 6.28), alpha: rnd(0.35, 0.85) });
            }
            for (let i = 0; i < 4; i++) {
                amb.push({ smoke: true, x: rnd(20, W - 20), y: rnd(H * 0.5, H + 20), rx: rnd(55, 95), ry: rnd(22, 36), vy: rnd(-0.18, -0.35), alpha: rnd(0.06, 0.12) });
            }
        } else if (biome === "mare") {
            for (let i = 0; i < 18; i++) {
                amb.push({ bubble: true, x: rnd(10, W - 10), y: rnd(H * 0.25, H + 10), r: rnd(1.0, 2.8), vy: rnd(-0.18, -0.45), phase: rnd(0, 6.28), alpha: rnd(0.18, 0.45) });
            }
            for (let i = 0; i < 4; i++) {
                amb.push({ caustic: true, x: rnd(35, W - 35), y: rnd(15, H * 0.45), rx: rnd(45, 85), ry: rnd(16, 28), phase: rnd(0, 6.28), alpha: rnd(0.05, 0.10) });
            }
        } else if (biome === "cripta") {
            for (let i = 0; i < 4; i++) {
                amb.push({ mist: true, x: rnd(-70, W), y: rnd(H * 0.72, H + 8), rx: rnd(90, 150), ry: rnd(24, 38), vx: rnd(0.05, 0.12), alpha: rnd(0.07, 0.14) });
            }
            for (let i = 0; i < 7; i++) {
                amb.push({ wisp: true, x: rnd(20, W - 20), y: rnd(H * 0.28, H * 0.82), r: rnd(1.8, 3.2), vx: rnd(-0.12, 0.12), vy: rnd(-0.1, 0.1), phase: rnd(0, 6.28), freq: rnd(0.0012, 0.0028) });
            }
        } else if (biome === "sottosuolo") {
            for (let i = 0; i < 24; i++) {
                amb.push({ spore: true, x: rnd(8, W - 8), y: rnd(12, H - 10), r: rnd(1.0, 2.3), vx: rnd(-0.08, 0.08), vy: rnd(-0.12, -0.02), phase: rnd(0, 6.28), cyan: Math.random() < 0.42 });
            }
        }
        this.areaAmbientParticles = amb;

        // Particelle Stagionali
        const seas: any[] = [];
        if (season === "primavera") {
            for (let i = 0; i < 22; i++) {
                seas.push({ x: rnd(-20, W), y: rnd(-20, H), vx: rnd(0.22, 0.55), vy: rnd(0.22, 0.52), rx: rnd(1.6, 2.8), ry: rnd(0.9, 1.5), rot: rnd(0, 6.28), vrot: rnd(-0.03, 0.03), phase: rnd(0, 6.28), pink: Math.random() < 0.65, alpha: rnd(0.45, 0.82) });
            }
        } else if (season === "autunno") {
            const leafCols = ["#d98a2b", "#c45b28", "#e0a93e", "#a84420"];
            for (let i = 0; i < 20; i++) {
                seas.push({ x: rnd(-20, W), y: rnd(-20, H), vx: rnd(0.25, 0.65), vy: rnd(0.28, 0.62), rx: rnd(2.2, 3.6), ry: rnd(1.1, 1.9), rot: rnd(0, 6.28), vrot: rnd(-0.04, 0.04), phase: rnd(0, 6.28), col: leafCols[i % leafCols.length], alpha: rnd(0.55, 0.88) });
            }
        }
        this.areaSeasonParticles = seas;

        const ctx = cv.getContext("2d");
        if (!ctx) return;
        const tick = (now: number) => {
            if (!document.body.contains(cv)) { this.stopAreaWeatherCanvas(); return; }
            ctx.clearRect(0, 0, W, H);

            // 1. Disegna Meteo
            if (mode === "pioggia" || mode === "temporale") {
                const mist = ctx.createLinearGradient(0, H * 0.55, 0, H);
                mist.addColorStop(0, "rgba(140, 170, 210, 0)");
                mist.addColorStop(1, mode === "temporale" ? "rgba(95, 125, 165, 0.20)" : "rgba(130, 160, 195, 0.12)");
                ctx.fillStyle = mist;
                ctx.fillRect(0, H * 0.55, W, H * 0.45);
                ctx.lineCap = "round";
                for (const p of this.areaWeatherParticles) {
                    p.x += p.vx; p.y += p.vy;
                    if (p.y > H + 15 || p.x < -30) { p.x = rnd(-10, W + 45); p.y = rnd(-35, -5); }
                    const grad = ctx.createLinearGradient(p.x, p.y, p.x - p.vx * 1.6, p.y - p.len);
                    grad.addColorStop(0, `rgba(210, 232, 255, ${p.alpha.toFixed(2)})`);
                    grad.addColorStop(1, "rgba(180, 210, 245, 0)");
                    ctx.strokeStyle = grad; ctx.lineWidth = p.width;
                    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.4, p.y - p.len); ctx.stroke();
                }
                if (mode === "temporale") {
                    if (now >= this.areaNextLightningAt) {
                        this.areaLightningAlpha = rnd(0.32, 0.58);
                        this.areaNextLightningAt = now + (Math.random() < 0.3 ? rnd(160, 320) : rnd(4200, 10500));
                    }
                    if (this.areaLightningAlpha > 0.01) {
                        this.drawSoftEllipse(ctx, W * 0.5, 12, W * 0.72, H * 0.85, `rgba(225, 240, 255, ${this.areaLightningAlpha.toFixed(2)})`, "rgba(140, 180, 255, 0)");
                        this.areaLightningAlpha *= 0.84;
                    }
                }
            } else if (mode === "neve" || mode === "bufera") {
                for (const p of this.areaWeatherParticles) {
                    p.y += p.vy;
                    p.x += p.vx + Math.sin(now * p.driftFreq + p.phase) * p.driftAmp;
                    if (p.y > H + 6) { p.y = -6; p.x = rnd(0, W + (mode === "bufera" ? 40 : 0)); }
                    if (p.x < -8) p.x = W + 6;
                    if (p.x > W + 8) p.x = -6;
                    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 1.6);
                    g.addColorStop(0, `rgba(245, 250, 255, ${p.alpha.toFixed(2)})`);
                    g.addColorStop(1, "rgba(220, 238, 255, 0)");
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.6, 0, Math.PI * 2); ctx.fill();
                }
            } else if (mode === "sabbia") {
                for (const p of this.areaWeatherParticles) {
                    p.x += p.vx;
                    if (p.cloud) {
                        if (p.x - p.rx > W + 20) p.x = -p.rx - 20;
                        this.drawSoftEllipse(ctx, p.x, p.y, p.rx, p.ry, `rgba(218, 168, 92, ${p.alpha.toFixed(3)})`, "rgba(180, 128, 56, 0)");
                    } else {
                        p.y += p.vy;
                        if (p.x > W + 8) { p.x = -8; p.y = rnd(0, H); }
                        ctx.fillStyle = `rgba(235, 192, 120, ${p.alpha.toFixed(2)})`;
                        ctx.fillRect(p.x, p.y, p.r * 1.6, p.r * 0.7);
                    }
                }
            } else if (mode === "nuvoloso") {
                for (const p of this.areaWeatherParticles) {
                    p.x += p.vx;
                    if (p.x - p.rx > W + 20) p.x = -p.rx - 20;
                    this.drawSoftEllipse(ctx, p.x, p.y, p.rx, p.ry, `rgba(115, 130, 152, ${p.alpha.toFixed(3)})`, "rgba(60, 72, 92, 0)");
                }
            }

            // 2. Disegna Effetti Ambientali per Bioma
            if (biome === "calore") {
                for (const p of this.areaAmbientParticles) {
                    p.y += p.vy;
                    const waveX = p.x + Math.sin(now * 0.0014 + p.phase) * 14;
                    if (p.y + p.ry < H * 0.35) { p.y = H + p.ry; p.x = rnd(20, W - 20); }
                    this.drawSoftEllipse(ctx, waveX, p.y, p.rx, p.ry, `rgba(255, 200, 110, ${p.alpha.toFixed(3)})`, "rgba(255, 175, 70, 0)");
                }
            } else if (biome === "giungla") {
                for (const p of this.areaAmbientParticles) {
                    if (p.mist) {
                        p.x += p.vx;
                        if (p.x - p.rx > W + 20) p.x = -p.rx - 20;
                        this.drawSoftEllipse(ctx, p.x, p.y, p.rx, p.ry, `rgba(120, 185, 145, ${p.alpha.toFixed(3)})`, "rgba(80, 140, 105, 0)");
                    } else {
                        p.x += p.vx + Math.sin(now * p.freq + p.phase) * 0.25;
                        p.y += p.vy + Math.cos(now * p.freq * 1.2 + p.phase) * 0.18;
                        if (p.x < 5) p.x = W - 5; if (p.x > W - 5) p.x = 5;
                        if (p.y < 15) p.y = H - 15; if (p.y > H - 10) p.y = 20;
                        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.003 + p.phase));
                        const col = p.glow ? `rgba(205, 255, 130, ${(pulse * 0.72).toFixed(2)})` : `rgba(25, 22, 18, ${(pulse * 0.55).toFixed(2)})`;
                        ctx.fillStyle = col;
                        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
                    }
                }
            } else if (biome === "gelo") {
                for (const p of this.areaAmbientParticles) {
                    p.y += p.vy;
                    p.x += Math.sin(now * 0.001 + p.phase) * 0.18;
                    if (p.y > H + 4) { p.y = -4; p.x = rnd(0, W); }
                    const shimmer = p.alpha * (0.55 + 0.45 * Math.sin(now * 0.004 + p.phase));
                    ctx.fillStyle = `rgba(215, 242, 255, ${shimmer.toFixed(2)})`;
                    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
                }
            } else if (biome === "brace") {
                for (const p of this.areaAmbientParticles) {
                    p.y += p.vy;
                    if (p.smoke) {
                        if (p.y + p.ry < 0) { p.y = H + p.ry; p.x = rnd(20, W - 20); }
                        this.drawSoftEllipse(ctx, p.x + Math.sin(now * 0.0009 + p.y * 0.02) * 8, p.y, p.rx, p.ry, `rgba(90, 72, 66, ${p.alpha.toFixed(3)})`, "rgba(30, 22, 20, 0)");
                    } else {
                        p.x += Math.sin(now * 0.002 + p.phase) * 0.35;
                        if (p.y < -6) { p.y = H + 6; p.x = rnd(10, W - 10); }
                        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2);
                        g.addColorStop(0, `rgba(255, 195, 85, ${p.alpha.toFixed(2)})`);
                        g.addColorStop(1, "rgba(255, 90, 20, 0)");
                        ctx.fillStyle = g;
                        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2, 0, Math.PI * 2); ctx.fill();
                    }
                }
            } else if (biome === "uccelli" && mode === "sereno") {
                if (now >= this.areaNextBirdAt && this.areaBirds.length === 0) {
                    const dir = Math.random() < 0.5 ? 1 : -1;
                    const baseY = rnd(18, 52);
                    const cnt = Math.floor(rnd(2, 4));
                    for (let i = 0; i < cnt; i++) {
                        this.areaBirds.push({
                            x: dir > 0 ? -15 - i * rnd(12, 22) : W + 15 + i * rnd(12, 22),
                            y: baseY + rnd(-8, 10),
                            vx: dir * rnd(0.85, 1.35),
                            wingPhase: rnd(0, 6.28),
                            size: rnd(2.8, 4.2)
                        });
                    }
                    this.areaNextBirdAt = now + rnd(9000, 18000);
                }
                ctx.strokeStyle = "rgba(25, 22, 20, 0.55)";
                ctx.lineWidth = 1.1;
                for (let i = this.areaBirds.length - 1; i >= 0; i--) {
                    const b = this.areaBirds[i];
                    b.x += b.vx;
                    b.y += Math.sin(now * 0.004 + b.wingPhase) * 0.12;
                    const flap = Math.sin(now * 0.018 + b.wingPhase) * (b.size * 0.65);
                    ctx.beginPath();
                    ctx.moveTo(b.x - b.size, b.y - flap);
                    ctx.quadraticCurveTo(b.x - b.size * 0.4, b.y - b.size * 0.4, b.x, b.y);
                    ctx.quadraticCurveTo(b.x + b.size * 0.4, b.y - b.size * 0.4, b.x + b.size, b.y - flap);
                    ctx.stroke();
                    if (b.x < -30 || b.x > W + 30) this.areaBirds.splice(i, 1);
                }
            } else if (biome === "mare") {
                for (const p of this.areaAmbientParticles) {
                    if (p.caustic) {
                        const sx = p.x + Math.sin(now * 0.0012 + p.phase) * 18;
                        const a = p.alpha * (0.6 + 0.4 * Math.sin(now * 0.002 + p.phase));
                        this.drawSoftEllipse(ctx, sx, p.y, p.rx, p.ry, `rgba(120, 225, 255, ${a.toFixed(3)})`, "rgba(60, 170, 220, 0)");
                    } else {
                        p.y += p.vy;
                        const bx = p.x + Math.sin(now * 0.0025 + p.phase) * 3.5;
                        if (p.y < -6) { p.y = H + 6; p.x = rnd(10, W - 10); }
                        ctx.strokeStyle = `rgba(190, 240, 255, ${p.alpha.toFixed(2)})`;
                        ctx.lineWidth = 0.85;
                        ctx.beginPath(); ctx.arc(bx, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
                    }
                }
            } else if (biome === "cripta") {
                for (const p of this.areaAmbientParticles) {
                    if (p.mist) {
                        p.x += p.vx;
                        if (p.x - p.rx > W + 20) p.x = -p.rx - 20;
                        this.drawSoftEllipse(ctx, p.x, p.y, p.rx, p.ry, `rgba(145, 168, 195, ${p.alpha.toFixed(3)})`, "rgba(90, 110, 135, 0)");
                    } else {
                        p.x += p.vx + Math.sin(now * p.freq + p.phase) * 0.18;
                        p.y += p.vy + Math.cos(now * p.freq * 1.1 + p.phase) * 0.14;
                        if (p.x < 10) p.x = W - 10; if (p.x > W - 10) p.x = 10;
                        if (p.y < 20) p.y = H * 0.78; if (p.y > H - 15) p.y = H * 0.3;
                        const pulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(now * 0.0028 + p.phase));
                        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.2);
                        g.addColorStop(0, `rgba(170, 235, 255, ${(pulse * 0.75).toFixed(2)})`);
                        g.addColorStop(1, "rgba(100, 180, 255, 0)");
                        ctx.fillStyle = g;
                        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2); ctx.fill();
                    }
                }
            } else if (biome === "sottosuolo") {
                for (const p of this.areaAmbientParticles) {
                    p.x += p.vx + Math.sin(now * 0.0016 + p.phase) * 0.12;
                    p.y += p.vy;
                    if (p.y < -5) { p.y = H + 5; p.x = rnd(8, W - 8); }
                    if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
                    const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.0024 + p.phase));
                    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.4);
                    g.addColorStop(0, p.cyan ? `rgba(110, 245, 255, ${(pulse * 0.72).toFixed(2)})` : `rgba(205, 130, 255, ${(pulse * 0.72).toFixed(2)})`);
                    g.addColorStop(1, p.cyan ? "rgba(60, 190, 230, 0)" : "rgba(140, 60, 210, 0)");
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2); ctx.fill();
                }
            }

            // 3. Disegna Stagioni (Petali / Foglie)
            if (season === "primavera" || season === "autunno") {
                for (const p of this.areaSeasonParticles) {
                    p.x += p.vx + Math.sin(now * 0.0018 + p.phase) * 0.35;
                    p.y += p.vy;
                    p.rot += p.vrot;
                    if (p.y > H + 8 || p.x > W + 12) { p.x = rnd(-25, W * 0.85); p.y = rnd(-18, -4); }
                    ctx.save();
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.rot);
                    ctx.globalAlpha = p.alpha;
                    ctx.fillStyle = season === "primavera" ? (p.pink ? "#f7b8cc" : "#fff2f6") : p.col;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }

            this.areaWeatherRaf = requestAnimationFrame(tick);
        };
        this.areaWeatherRaf = requestAnimationFrame(tick);
    }

    private resolveHeroPortraitBase(el: HTMLElement): string | null {
        if (el.className === this.heroPortraitLastClass && this.heroPortraitBase !== null) {
            return this.heroPortraitBase;
        }
        const prevInline = el.style.backgroundImage;
        if (prevInline) el.style.backgroundImage = "";
        const computedBg = window.getComputedStyle(el).backgroundImage || "";
        if (prevInline) el.style.backgroundImage = prevInline;

        let base: string | null = null;
        let isStatic = false;
        const mPortrait = /images\/rpg\/portraits\/([a-z0-9_]+?)(?:_(?:dmg[1-4]|hit))?\.jpg/i.exec(computedBg);
        if (mPortrait) {
            base = mPortrait[1];
            isStatic = false;
        } else {
            const mMob = /images\/rpg\/mobs\/([a-z0-9_]+?)(?:_hit)?\.jpg/i.exec(computedBg);
            if (mMob) {
                base = mMob[1];
                isStatic = true;
            }
        }

        this.heroPortraitLastClass = el.className;
        this.heroPortraitBase = base;
        this.heroPortraitIsStatic = isStatic;
        if (base) {
            const cacheKey = (isStatic ? "mob:" : "pg:") + base;
            if (!LayoutManager.heroPortraitPreloaded.has(cacheKey)) {
                LayoutManager.heroPortraitPreloaded.add(cacheKey);
                if (isStatic) {
                    const img = new Image();
                    img.src = `images/rpg/mobs/${base}_hit.jpg`;
                } else {
                    ["_dmg1.jpg", "_dmg2.jpg", "_dmg3.jpg", "_dmg4.jpg", "_hit.jpg", "_hit_overlay.png"].forEach((sfx) => {
                        const img = new Image();
                        img.src = `images/rpg/portraits/${base}${sfx}`;
                    });
                }
            }
        }
        return base;
    }

    private applyHeroPortraitVisual(el: HTMLElement) {
        const base = this.resolveHeroPortraitBase(el);
        if (!base) return;
        el.dataset.dmgStage = this.heroPortraitIsStatic ? "static" : String(this.heroPortraitStage);
        if (this.heroPortraitIsStatic) {
            if (this.heroPortraitHitActive) {
                el.style.backgroundImage = `url("images/rpg/mobs/${base}_hit.jpg")`;
            } else {
                el.style.backgroundImage = "";
            }
            return;
        }
        if (this.heroPortraitHitActive) {
            if (this.heroPortraitStage > 0) {
                el.style.backgroundImage = `url("images/rpg/portraits/${base}_hit_overlay.png"), url("images/rpg/portraits/${base}_dmg${this.heroPortraitStage}.jpg")`;
            } else {
                el.style.backgroundImage = `url("images/rpg/portraits/${base}_hit.jpg")`;
            }
        } else if (this.heroPortraitStage > 0) {
            el.style.backgroundImage = `url("images/rpg/portraits/${base}_dmg${this.heroPortraitStage}.jpg")`;
        } else {
            el.style.backgroundImage = "";
        }
    }

    public triggerHeroPortraitHitFlash(opts?: { durationMs?: number; force?: boolean }) {
        const el = document.querySelector('[data-ctrl-id="hero_portrait"]') as HTMLElement | null;
        if (!el) return;
        const base = this.resolveHeroPortraitBase(el);
        if (!base) return;
        const now = Date.now();
        const minGap = opts?.force ? 550 : 1800;
        if (now - this.heroPortraitLastHitAt < minGap) return;
        this.heroPortraitLastHitAt = now;
        this.heroPortraitHitActive = true;
        this.applyHeroPortraitVisual(el);
        if (this.heroPortraitHitTimer) clearTimeout(this.heroPortraitHitTimer);
        const duration = opts?.durationMs ?? 360;
        this.heroPortraitHitTimer = setTimeout(() => {
            this.heroPortraitHitActive = false;
            this.heroPortraitHitTimer = null;
            const cur = document.querySelector('[data-ctrl-id="hero_portrait"]') as HTMLElement | null;
            if (cur) this.applyHeroPortraitVisual(cur);
        }, duration);
    }

    public updateHeroPortraitDamageState(allowHitFlash: boolean) {
        const el = document.querySelector('[data-ctrl-id="hero_portrait"]') as HTMLElement | null;
        if (!el) return;
        const sthis = this.getScriptThis();
        const rawHp = (sthis && sthis["TSHp"] !== undefined) ? sthis["TSHp"] : this.scripting?.getVariableValue("TSHp");
        const rawMax = (sthis && sthis["TSMaxHp"] !== undefined) ? sthis["TSMaxHp"] : this.scripting?.getVariableValue("TSMaxHp");
        const spells = String((sthis && sthis["TSSpells"] !== undefined) ? sthis["TSSpells"] : (this.scripting?.getVariableValue("TSSpells") || ""));
        const hp = parseInt(String(rawHp), 10);
        const maxHp = parseInt(String(rawMax), 10);
        const hasValidHp = Number.isFinite(hp) && Number.isFinite(maxHp) && maxHp > 0;
        const hpPct = hasValidHp ? (hp / maxHp) * 100 : 100;

        // Bordo ritratto reattivo (Sanctuary / HP critici <=30%)
        el.dataset.sanc = spells.indexOf("S") !== -1 ? "1" : "0";
        el.dataset.lowhp = (hasValidHp && hpPct <= 30) ? "1" : "0";

        // Auto-stato svenuto quando HP <= 0
        if (hasValidHp && hp <= 0 && this.areaStatus !== "unconscious") {
            this.setAreaStatus("unconscious");
        } else if (hasValidHp && hp > 0 && this.areaStatus === "unconscious") {
            this.setAreaStatus(null);
        }

        // Soglie richieste: 100-81% (0), 80-61% (1), 60-31% (2), 30-5% (3), <5% o negativo (4)
        let nextStage = 0;
        if (hasValidHp && (hp <= 0 || hpPct < 5)) nextStage = 4;
        else if (hpPct <= 30) nextStage = 3;
        else if (hpPct <= 60) nextStage = 2;
        else if (hpPct <= 80) nextStage = 1;

        const prevStage = this.heroPortraitStage;
        const prevHp = this.heroPortraitLastHp;
        this.heroPortraitStage = nextStage;
        if (hasValidHp) this.heroPortraitLastHp = hp;

        // Attiva il frame "_hit" solo su colpi rilevanti (>=12% HP persi in un colpo o cambio fascia danno)
        let shouldFlash = false;
        if (allowHitFlash && hasValidHp && prevHp !== null && hp < prevHp) {
            const dropPct = ((prevHp - hp) / maxHp) * 100;
            if (dropPct >= 12 || nextStage > prevStage) {
                shouldFlash = true;
            }
        }

        if (shouldFlash) {
            this.triggerHeroPortraitHitFlash({ durationMs: 340, force: false });
        } else {
            this.applyHeroPortraitVisual(el);
        }
    }

    private RefreshControl(c: Control, parentControl?: JQuery) {
        let cont = this.createContent(c, false);
        let ui = this.controls.get(c);
        if (!ui) {
            console.error("Control not found for RefreshControl: " + c.id);
            return;
        }
        const ccont = $(".ui-control-content", ui);
        if (ccont.length && c.type != ControlType.Tabs) {
            ccont[0].innerHTML = cont;
        }
        this.ApplyStyles(c);

        if (parentControl) {
            $(".ui-control-content", parentControl).first().append(ui);
        }

        if (c.items) for (const ci of c.items) {
            this.RefreshControl(ci, ui)
        }
    }

    private ApplyStyles(c: Control) {
        if (c.checkbox) this.checkCheckbox(c);
        if (c.gauge) this.checkGauge(c);
        if (c.visible) this.checkVisible(c);
        if (c.blink) this.checkBlink(c);
        if (c.cssClass && c.cssClass.indexOf("%(") != -1) this.checkCssClass(c, false);
    }

    public getCurrent():LayoutDefinition {
        let cp:string;
        if (!(cp = this.profileManager.getCurrent())) {
            return null;
        }
        let prof = this.profileManager.getProfile(cp).layout;
        return prof;
    }

    public profileConnected() {
        this.unload();
        this.load();
    }

    public profileDisconnected() {
        this.unload();
    }

    static emptyLayout():LayoutDefinition  {
        let vn = getVersionNumbers(AppInfo.Version)
        const ret = {
            "version": LayoutVersion,
            "customized": false,
            requiresClientMajor: vn[0],
            requiresClientMinor: vn[1],
            requiresClientRevision: vn[2],
            "panes": [
              {
                "position": 6,
                "id": "row-bottom-right",
                "background": "rgb(21 106 167 / 77%);"
              }
            ],
            "items": [
              {
                "id": "tap_ui",
                "w": 150,
                "h": 150,
                "paneId": "row-bottom-right",
                "type": 1,
                "css": "margin:0;border:0;padding:0;position:absolute;top:-150px;right:0;background-image:url(css/images/clickUI-small.png) !important;opacity:0.7;",
                "stack": 0,
                "content": "",
                "visible": "ClickControls"
              },
              {
                "parent": "tap_ui",
                "background": "transparent",
                "w": 40,
                "h": 40,
                "x": 5,
                "y": 5,
                "paneId": "row-bottom-right",
                "type": 0,
                "css": "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
                "stack": 0,
                "content": "",
                "commands": "attack",
                "tooltip": "Assisti gruppo o attacca il primo mob"
              },
              {
                "parent": "tap_ui",
                "background": "transparent",
                "w": 40,
                "h": 40,
                "x": 55,
                "y": 5,
                "paneId": "row-bottom-right",
                "type": 0,
                "css": "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
                "stack": 0,
                "content": "",
                "commands": "nord"
              },
              {
                "parent": "tap_ui",
                "background": "transparent",
                "w": 40,
                "h": 40,
                "x": 105,
                "y": 5,
                "paneId": "row-bottom-right",
                "type": 0,
                "css": "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
                "stack": 0,
                "content": "",
                "commands": "up"
              },
              {
                "parent": "tap_ui",
                "background": "transparent",
                "w": 40,
                "h": 40,
                "x": 5,
                "y": 55,
                "paneId": "row-bottom-right",
                "type": 0,
                "css": "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
                "stack": 0,
                "content": "",
                "commands": "west"
              },
              {
                "parent": "tap_ui",
                "background": "transparent",
                "w": 40,
                "h": 40,
                "x": 55,
                "y": 55,
                "paneId": "row-bottom-right",
                "type": 0,
                "css": "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
                "stack": 0,
                "content": "",
                "commands": "stoporfleeorlook",
                "tooltip": "Stoppa o flea, o se fuori combat guarda"
              },
              {
                "parent": "tap_ui",
                "background": "transparent",
                "w": 40,
                "h": 40,
                "x": 105,
                "y": 55,
                "paneId": "row-bottom-right",
                "type": 0,
                "css": "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
                "stack": 0,
                "content": "",
                "commands": "est"
              },
              {
                "parent": "tap_ui",
                "background": "transparent",
                "w": 40,
                "h": 40,
                "x": 5,
                "y": 105,
                "paneId": "row-bottom-right",
                "type": 0,
                "css": "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
                "stack": 0,
                "content": "",
                "commands": "casta",
                "tooltip": "Cura o casta"
              },
              {
                "parent": "tap_ui",
                "background": "transparent",
                "w": 40,
                "h": 40,
                "x": 55,
                "y": 105,
                "paneId": "row-bottom-right",
                "type": 0,
                "css": "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
                "stack": 0,
                "content": "",
                "commands": "sud"
              },
              {
                "parent": "tap_ui",
                "background": "transparent",
                "w": 40,
                "h": 40,
                "x": 105,
                "y": 105,
                "paneId": "row-bottom-right",
                "type": 0,
                "css": "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
                "stack": 0,
                "content": "",
                "commands": "down"
              }
            ]
          };
        return ret;
    }

    public load() {
        if (!this.profileManager) return
        let cp:string;
        cp = this.profileManager.getCurrent();

        this.unload();
        
        if (!cp) {
            this.loadLayout(LayoutManager.emptyLayout());
            return;
        }

        let prof = this.profileManager.getProfile(cp);
        if (prof && prof.useLayout && prof.layout) {
             this.loadLayout(prof.layout);
             if (this.askingUser != prof) this.checkNewerLayoutExists(prof);
        } else if (prof && !prof.useLayout) {
            this.loadLayout(LayoutManager.emptyLayout());
        }

        this.triggerChanged();
    }

    redockWindowsWithAnchor() {
        if (this.profileManager) {
            let wm = this.profileManager.windowManager
            let docks = this.findDockingPositions(null)
            for (const dk of docks) {
                const w = wm.windows.get(dk.content)
                if (w && w.data) {
                    w.data.docked = true
                    w.data.collapsed = false
                }
            }
        }
    }

    async checkNewerLayoutExists(prof: Profile) {
        if (!prof || !prof.layout || !this.onlineBaseLayout) return;

        this.askingUser = prof
        const skipped = this.scripting.getScriptThis()["skipLayoutVersion"];

        const wantMedieval = LayoutManager.isMedievalTheme();
        const hasMedieval = LayoutManager.isMedievalLayoutDef(prof.layout);
        const themeMismatch = wantMedieval !== hasMedieval;

        if (themeMismatch) {
            if (!prof.layout.customized) {
                await this.updateLayout(prof, this.onlineBaseLayout);
                setTimeout(() => {
                    this.reloadLayout();
                }, 100);
                this.askingUser = null;
                return;
            } else {
                const targetName = wantMedieval ? "Medievale RPG" : "Classico";
                const r = await Messagebox.Question(`Il tema attivo richiede il layout ${targetName}, ma questo personaggio usa un layout personalizzato di un altro tema.\n\nVuoi passare al layout ${targetName} predefinito? (Scegli No per mantenere il tuo layout attuale)`);
                if (r.button == Button.Ok) {
                    await this.updateLayout(prof, this.onlineBaseLayout);
                    setTimeout(() => {
                        this.reloadLayout();
                    }, 100);
                }
                this.askingUser = null;
                return;
            }
        }

        if ((prof.layout.version||0) < this.onlineBaseLayout.version && (!skipped || skipped < this.onlineBaseLayout.version)) {
            if (prof.layout.customized) {
                const r = await Messagebox.Question(`Questo personaggio sta usando una predisposizione schermo propria\n
creata quando esisteva una versione precedente di quello preimpostato.\n
Scegli No per continuare a usare la corrente.\n
Se invece vuoi aggiornare su quella nuova scegli Si\n\n
N.b. Se scegli Si perderai tutte le proprie modifiche al layout.`);
                if (r.button == Button.Ok) {
                    this.updateLayout(prof, this.onlineBaseLayout)
                    setTimeout(() => {
                        this.reloadLayout()
                    }, 100)
                } else {
                    this.scripting.getScriptThis()["skipLayoutVersion"] = this.onlineBaseLayout.version;
                }
            } else {
                const r = await Messagebox.Question(`C'e' una nuova versione della predisposizione schermo.\n
Vuoi aggiornarla per questo profilo?\n
Se ora rispondi No dovrai aggiornare manualmente dalla finestra Disposizione schermo.`);
                if (r.button == Button.Ok) {
                    this.updateLayout(prof, this.onlineBaseLayout)
                    setTimeout(() => {
                        this.reloadLayout();
                    }, 100)
                } else {
                    this.scripting.getScriptThis()["skipLayoutVersion"] = this.onlineBaseLayout.version;
                }
            }
        }
        this.askingUser = null
    }

    private async reloadLayout() {
        let ws:WindowDefinition[] = [];
        if (this.profileManager) for (const w of this.profileManager.windowManager.windows) {
            if (w[1].data.visible) {
                ws.push(w[1])
                await this.profileManager.windowManager.destroyWindow(w[0], false)
            }
        }
        this.redockWindowsWithAnchor();
        this.load();
        if (this.profileManager) for (const w of ws) {
            await this.profileManager.windowManager.show(w.data.name)
        }
    }

    public async updateLayoutOfCurrentProfile() {
        let cp:string;
        cp = this.profileManager.getCurrent();

        if (!cp) {
            Messagebox.Show("Errore", "Non e' possibile aggiornare il layout al profilo base.")
            return null;
        }

        if (!this.onlineBaseLayout) {
            Messagebox.Show("Errore", "Non c'e' un layout base.")
            return null;
        }

        let prof = this.profileManager.getProfile(cp);
        if (prof) {
            await this.updateLayout(prof, this.onlineBaseLayout)
        }
        return prof 
    }

    async updateLayout(prof: Profile, newLayout: LayoutDefinition) {
        if ((denyClientVersion(newLayout))) {
            Messagebox.Show("Errore", `E' impossibile caricare questa versione.\nE' richiesta una versione piu' alta del client.\n\nAggiorna il client che usi per poter usare questa configurazione.\n\n<a href="https://temporasanguinis.github.io/TS2-Client/" target="_blank">Scarica l'ultima versione da qui</a>`)
            return;
        }
        prof.layout = newLayout;
        this.profileManager.saveProfiles(true);
    }

    public unload() {
        this.deleteLayout();
        this.release();
    }

    public release() {
        EvtScriptEvent.release(this.handleEvent);
        this.layout = null;
        this.scripts.clear();
        this.parents.clear();
        this.changedVariables.clear()
        this.variableChangedMap.clear();
        this.variableStyleChangedMap.clear();
        this.controls.clear();
        this.heroPortraitBase = null;
        this.heroPortraitLastClass = "";
        this.heroPortraitStage = 0;
        this.heroPortraitLastHp = null;
        this.heroPortraitHitActive = false;
        this.stopAreaWeatherCanvas();
        if (this.heroPortraitHitTimer) {
            clearTimeout(this.heroPortraitHitTimer);
            this.heroPortraitHitTimer = null;
        }
    }

    public exportToFile() {
        let json = JSON.stringify(this.layout, null, 2);
        let blob = new Blob([json], {type: "octet/stream"});
        let url = window.URL.createObjectURL(blob);

        let link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", "layout.json");
        link.style.visibility = "hidden";

        document.body.appendChild(link);
        link.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(link);
    }

    public ImportText(text: any) {
        if (!this.profileManager.getCurrent()) {
            Messagebox.Show("Errore", "Impossibile caricare layout nel profilo base.");
            return;
        }
        let vals = typeof text == "string" ? JSON.parse(text) : text;
        this.profileManager.getProfile(this.profileManager.getCurrent()).layout = vals;
        this.profileManager.evtProfileChanged.fire({current:this.profileManager.getCurrent()});
        this.unload();
        this.layout = vals;
        this.loadLayout(this.layout);
        this.triggerChanged();
    }

    public importFromFile() {
        let inp: HTMLInputElement = document.createElement("input");
        inp.type = "file";
        inp.style.visibility = "hidden";

        inp.addEventListener("change", (e: any) => {
            let file = e.target.files[0];
            if (!file) {
                return;
            }

            let reader = new FileReader();
            reader.onload = (e1: any) => {
                let text = e1.target.result;
                this.ImportText(text);
            };
            reader.readAsText(file);

        });

        document.body.appendChild(inp);
        inp.click();
        document.body.removeChild(inp);
    }

    loadLayout(layout: LayoutDefinition) {
        this.createScriptThis()
        this.variableChangedMap.clear();
        this.variableStyleChangedMap.clear();
        if (!layout) return;
        EvtScriptEvent.handle(this.handleEvent);
        
        this.layout = layout;
        
        const foreColor = LayoutManager.getForecolor(layout)
        $(".content-wrapper").css("color", foreColor);
        const backColor = LayoutManager.getBackcolor(layout)
        $(".content-wrapper").css("background-color", backColor);
        const cmdBack = layout.panes.find(p => p.position == PanelPosition.PaneBottomLeft)?.background || backColor;
        $("#row-input").css("background-color", cmdBack);
        
        for (const p of layout.panes) {

            let cssObj:any = {
                background: (p.background || "transparent")
            };
            if (p.autoexpand && p.width) {
                cssObj.maxWidth = (p.width)
            } else {
                cssObj.width = (p.width || "auto")
            }
            if (p.autoexpand && p.height) {
                cssObj.maxHeight = (p.height)
            } else {
                cssObj.height = (p.height || "auto")
            }
            $("#"+p.id).css(cssObj);
        }

        if (this.layout.items?.length) {
            //this.loadFlatItems();
            populateItemsInPanes(this.layout)
        }

        this.loadHierarchical();
        this.updateHeroPortraitDamageState(false);
        this.applyAreaAtmosphere();
    }

    static getForecolor(layout: LayoutDefinition) {
        const isDarkTheme = $("body").hasClass("dark")
        return layout.color || isDarkTheme ? "#C5BFB1" : "#C5BFB1";
    }

    static getBackcolor(layout: LayoutDefinition) {
        const isDarkTheme = $("body").hasClass("dark")
        return layout.background || (isDarkTheme ? "#203C20" : "#156AA7")
    }

    createHierarchicalControl(indexer:{index:number}, c:Control, parent:Control, parentControl:JQuery):JQuery {
        let control: JQuery;
        this.controls.set(c, null);
        if (c.type == ControlType.Button) {
            control = this.createButton(c);
            if (c.id)
                this.parents.set(c.id, control);
        }
        else if (c.type == ControlType.DropDownButton) {
            control = this.createDropDownButton(c);
            if (c.id)
                this.parents.set(c.id, control);
        }
        else if (c.type == ControlType.Window) {
            control = this.createWindow(c);
            if (c.id)
                this.parents.set(c.id, control);
        }
        else if (c.type == ControlType.Tabs) {
            control = this.createTabs(c);
            if (c.id)
                this.parents.set(c.id, control);
        }
        else {
            control = this.createPanel(c);
            if (c.id)
                this.parents.set(c.id, control);
        }

        if (c.id) {
            control.attr("data-ctrl-id", c.id);
        }
        if (c.cssClass && c.cssClass.indexOf("%(") == -1) {
            control.addClass(c.cssClass);
        }
        if (c.tooltip) {
            control.attr("title", c.tooltip);
        }
        this.controls.set(c, control);
        if (c.cssClass && c.cssClass.indexOf("%(") != -1) {
            this.checkCssClass(c, true);
        }

        if (parent && parentControl) {
            if (parent.type == ControlType.Tabs) {
                this.attachTabPage(parent, parentControl, c, control);
            } else {
                $(".ui-control-content", parentControl).first().append(control);
            }
        }

        if (c.checkbox) {
            for (const v of c.checkbox.split(",")) {
                let variables = this.parseVariables(v);
                for (let variable of variables) {
                    if (!this.variableStyleChangedMap.has(variable)) this.variableStyleChangedMap.set(variable, []);
                    if (this.variableStyleChangedMap.get(variable).indexOf(c)==-1)
                        this.variableStyleChangedMap.get(variable).push(c);
                }
            }
            this.checkCheckbox(c);
        }

        if (c.gauge) {
            const vars = this.parseVariables(c.gauge)
            for (const v of vars) {
                if (!this.variableStyleChangedMap.has(v)) this.variableStyleChangedMap.set(v, []);
                if (this.variableStyleChangedMap.get(v).indexOf(c)==-1)
                    this.variableStyleChangedMap.get(v).push(c);
            }
            this.checkGauge(c);
        }

        if (c.visible) {
            for (const v of c.visible.split(",")) {
                let variables = this.parseVariables(v);
                for (let variable of variables) {
                    if (!this.variableStyleChangedMap.has(variable)) this.variableStyleChangedMap.set(variable, []);
                    if (this.variableStyleChangedMap.get(variable).indexOf(c)==-1)
                        this.variableStyleChangedMap.get(variable).push(c);
                }
            }
            this.checkVisible(c);
        }

        if (c.blink) {
            for (const v of c.blink.split(",")) {
                let variables = this.parseVariables(v);
                for (let variable of variables) {
                    if (!this.variableStyleChangedMap.has(variable)) this.variableStyleChangedMap.set(variable, []);
                    if (this.variableStyleChangedMap.get(variable).indexOf(c)==-1)
                        this.variableStyleChangedMap.get(variable).push(c);
                }
            }
            this.checkBlink(c);
        }

        indexer.index++

        for (const ci of (c.items||[])) {
            this.createHierarchicalControl(indexer, ci, c, control)
        }
        return control
    }

    loadHierarchical() {
        let indexer = {index: 0}
        for (const pane of this.layout.panes) {
            for (const c of (pane.items || [])) {
                let instance = this.createHierarchicalControl(indexer, c, null, null)
                $("#" + pane.id).append(instance);
            }
        }
    }

    private loadFlatItems() {
        let index = 0;
        for (const c of this.layout.items) {
            let control: JQuery;
            this.controls.set(c, null);
            if (c.type == ControlType.Button) {
                control = this.createButton(c);
                if (c.id)
                    this.parents.set(c.id, control);
            }
            else if (c.type == ControlType.DropDownButton) {
                control = this.createDropDownButton(c);
                if (c.id)
                    this.parents.set(c.id, control);
            }
            else if (c.type == ControlType.Panel) {
                control = this.createPanel(c);
                if (c.id)
                    this.parents.set(c.id, control);
            }
            else if (c.type == ControlType.Window) {
                control = this.createWindow(c);
                if (c.id)
                    this.parents.set(c.id, control);
            }

            if (c.tooltip) {
                control.attr("title", c.tooltip);
            }
            this.controls.set(c, control);
            if (c.parent && this.parents.has(c.parent)) {
                $($(".ui-control-content", this.parents.get(c.parent))[0]).append(control);
            } else { $("#" + c.paneId).append(control); }

            if (c.checkbox) {
                for (const v of c.checkbox.split(",")) {
                    let variables = this.parseVariables(v);
                    for (let variable of variables) {
                        if (!this.variableStyleChangedMap.has(variable)) this.variableStyleChangedMap.set(variable, []);
                        if (this.variableStyleChangedMap.get(variable).indexOf(c)==-1)
                            this.variableStyleChangedMap.get(variable).push(c);
                    }
                }
                this.checkCheckbox(c);
            }

            if (c.gauge) {
                for (const v of this.parseVariables(c.gauge)) {
                    if (!this.variableStyleChangedMap.has(v)) this.variableStyleChangedMap.set(v, []);
                    if (this.variableStyleChangedMap.get(v).indexOf(c)==-1)
                        this.variableStyleChangedMap.get(v).push(c);
                }
                this.checkGauge(c);
            }

            if (c.visible) {
                for (const v of c.visible.split(",")) {
                    let variables = this.parseVariables(v);
                    for (let variable of variables) {
                        if (!this.variableStyleChangedMap.has(variable)) this.variableStyleChangedMap.set(variable, []);
                        if (this.variableStyleChangedMap.get(variable).indexOf(c)==-1)
                            this.variableStyleChangedMap.get(variable).push(c);
                    }
                }
                this.checkVisible(c);
            }

            if (c.blink) {
                for (const v of c.blink.split(",")) {
                    let variables = this.parseVariables(v);
                    for (let variable of variables) {
                        if (!this.variableStyleChangedMap.has(variable)) this.variableStyleChangedMap.set(variable, []);
                        if (this.variableStyleChangedMap.get(variable).indexOf(c)==-1)
                            this.variableStyleChangedMap.get(variable).push(c);
                    }
                }
                this.checkBlink(c);
            }

            index++;
        }
    }

    parseVariables(v: string):string[] {
        let ret = v.split(/&&|&|!|==|!=|<=|>=|<|>|\/|\*|\+|-|,/)
                    .map(v => v.trim().replace(/\([^\)]\)/g,"")
                    .split(/\.|\[/g)[0]);
        ret = ret.filter(v => v.length && !isNumeric(v) && isAlphaNumeric(v));
        return ret;
    }

    splitLeftHandSide(v: string):string[] {

        let ret = this.splitNotBetween(v, 
            ["&&","&","!=","!","==","<=",">=","<",">","/","*","+","-",","], 
            ["'","`",'"']
        ).map(v => v.trim())

        ret = ret.filter(v => v.length);
        return ret;
    }

    checkGauge(c: Control) {
        let ui = this.controls.get(c);
        let color = c.color || "red";
        let bcolor = c.background || "transparent";
        let sthis = this.getScriptThis();
        let vars = c.gauge.split(",");
        vars = vars.map(v => this.evalExpression(v, sthis))
        const max = parseInt(vars[1]);
        const val = parseInt(vars[0]);
        let percent = Math.ceil((val/max)*100);
        if (isNaN(percent)) percent = 0;
        percent = Math.max(0, Math.min(100, percent));
        const el = ui[0] as HTMLElement;
        el.style.setProperty("--gauge-pct", `${percent}%`);
        el.style.background = `linear-gradient(90deg, ${color} 0 ${percent}%, rgba(0,0,0,0.3) ${percent}% ${percent}%, ${bcolor} ${percent+1}% 100%)`;
        if (c.gauge && c.gauge.indexOf("TickRemaining") !== -1) {
            el.dataset.tickSoon = (Number.isFinite(val) && val > 0 && val <= 5) ? "1" : "0";
        }
        if (c.gauge && c.gauge.indexOf("TSHp") !== -1) {
            this.updateHeroPortraitDamageState(true);
        }
    }

    checkVisible(c: Control) {
        this.checkExpression(c, c.visible, (ui, passed) => {
            if (c.type == ControlType.Window) {
                this.toggleDockedWindow(c.content, passed)
            } else {
                if (passed) {
                    ui.css({
                        "display": "inline-block"
                    });
                } else {
                    ui.css({
                        "display": "none"
                    });
                }
            }
        });
    }
    toggleDockedWindow(name: string, visible: boolean) {
        let wm = this.profileManager?.windowManager
        if (!wm) return

        let w = wm.windows.get(name) || (visible ? wm.createWindow(name) : null)
        if (!w || !w.window || !w.data.docked || !w.data.visible) return

        wm.toggleWinVisibility(visible, w.window)
    }

    getValue(obj:any, path:string) {

        const pathParts = path.split(/\.|(\[[^\]]+\])/).filter(Boolean);
    
        return pathParts.reduce((acc:Object, part:string) => {
            const isFunctionCall = part.endsWith(")") && part.lastIndexOf("(")>0
            if (part.startsWith('[') && part.endsWith(']')) {
                part = part.slice(1, -1);
    
                if (this.isString(part)) {
                    part = part.slice(1, -1);
                } else {
                    part = this.getValue(obj, part);
                }
            }
    
            let param = ""
            if (isFunctionCall) {
                param = part.substring(part.lastIndexOf("(")+1, part.length-1)
                part = part.substring(0, part.lastIndexOf("("))
            }
            if (acc && (acc.hasOwnProperty(part) || isNumeric(part))) {
                let ret = (acc as any)[part];
                if (ret && isFunctionCall) {
                    ret = ret(param)
                }
                return ret
            }
            return undefined;
        }, obj);
    }
    
    private isString(part: string) {
        return part.startsWith('"') && part.endsWith('"') ||
            part.startsWith("'") && part.endsWith("'") ||
            part.startsWith("`") && part.endsWith("`");
    }

    getSubExpression(sthis:any, varExpression:string):any {
        const parts = varExpression.split(/\.|\[/g);
        let val = sthis[parts[0]];
        if (val == undefined) {
            if (this.isString(varExpression)) {
                return varExpression
            } else if (isNumeric(varExpression)) {
                return varExpression.indexOf(".")>-1 ?
                         parseFloat(varExpression) :
                         parseInt(varExpression)
            } else {
                return undefined
            }
        };

        if (parts.length>1) {
            val = this.getValue(sthis, varExpression)
        } else if (typeof val == "function") {
            val = val()
        }
        return val;
    }

    checkExpression(c:Control, expression:string, func:(ui:JQuery, result:boolean)=>void) {
        if (!c || !expression) return;
        let ui = this.controls.get(c);
        let sthis = this.getScriptThis();
        const tmpExp = expression.split(",");
        const vars = tmpExp.map(v => {
            let r = v
            if (r[0] == "!") {
                r = r.slice(1)
            }
            return r
        });
        const isNegated = tmpExp.map(v => v.startsWith("!"));

        let allTrue = true;
        let i = 0;
        for (const v of vars) {
            const res = this.evalExpression(v, sthis);
            allTrue = allTrue && isNegated[i] ? !!!res : !!res;
            if (!allTrue) break;
            i++;
        }
        func(ui, allTrue);
    }

    private evalExpression(v: string, sthis: any) {
        let vr = this.splitLeftHandSide(v);
        let expr = v;
        vr.forEach(vrb => {
            let value = this.getSubExpression(sthis, vrb);
            value = (value ?? "")
            if (typeof value == "string" && !this.isString(value)) {
                value = '`' + (value) + '`'
            }
            expr = expr.replace(vrb, value);
        });
        try {
            const res = eval(expr);
            return res;
        } catch {
            EvtScriptEmitPrint.fire({
                owner:"LayoutManager",
                message: "Errore nella definizione del modello.\nImpossibile evaluare:\n"+v
            })
            return ""
        }
    }

    checkBlink(c: Control) {
        this.checkExpression(c, c.blink, (ui, passed) => {
            if (passed) {
                ui.addClass("blink");
            } else {
                ui.removeClass("blink");
            }
        });
    }

    checkCheckbox(c: Control) {
        this.checkExpression(c, c.checkbox, (ui, passed) => {
            if (passed) {
                ui.addClass("toggled");
            } else {
                ui.removeClass("toggled");
            }
        });
    }

    checkCssClass(c: Control, parseVariable: boolean = false) {
        let ui = this.controls.get(c);
        if (!ui || !c.cssClass) return;
        const prev = (ui.data("dyn-css-classes") as string) || "";
        if (prev) ui.removeClass(prev);
        const resolved = this.resolveTemplate(c, c.cssClass, parseVariable, this.variableStyleChangedMap).trim();
        if (resolved) ui.addClass(resolved);
        ui.data("dyn-css-classes", resolved);
    }

    deleteLayout() {
        for (const p of this.defaultPanes) {
            $("#"+p.id).empty();
            $("#"+p.id).attr("style","");
            $("#"+p.id).attr("class","");
        }
    }

    public createTabs(ctrl: Control): JQuery {
        let style = "";
        let cls = "layout-tabs";
        if (ctrl.color) {
            style += "color:" + ctrl.color + ";";
        }
        if (ctrl.background) {
            style += "background-color:" + ctrl.background + ";";
        }
        if (ctrl.w) {
            style += "width:" + ctrl.w + "px !important;";
        }
        if (ctrl.h) {
            style += "height:" + ctrl.h + "px !important;";
        }
        if (ctrl.position == Position.Fill) {
            style += "flex: 1;";
        }
        if (ctrl.css) {
            style += ctrl.css + ";";
        }
        const el = $(`<div tabindex="-1" class="${cls}" style="${style}"><div class="layout-tabs-header"></div><div class="layout-tabs-body"></div></div>`);
        return el;
    }

    private attachTabPage(parent: Control, parentControl: JQuery, child: Control, childControl: JQuery) {
        const header = parentControl.children(".layout-tabs-header").first();
        const body = parentControl.children(".layout-tabs-body").first();
        const tabIndex = header.children(".layout-tab-btn").length;
        const label = child.content || `Scheda ${tabIndex + 1}`;

        const pageWrap = $(`<div class="layout-tab-page"></div>`);
        // Clear the label text inside the page wrapper so the tab header owns the title cleanly
        if (child.type == ControlType.Panel && child.items?.length) {
            const inner = childControl.children(".ui-control-content").first();
            if (inner.length && inner[0].firstChild && inner[0].firstChild.nodeType === Node.TEXT_NODE) {
                inner[0].firstChild.textContent = "";
            }
        }
        pageWrap.append(childControl);
        body.append(pageWrap);

        const tabBtn = $(`<button type="button" tabindex="-1" class="layout-tab-btn">${label}</button>`);
        if (child.cssClass && child.cssClass.indexOf("%(") == -1) {
            tabBtn.addClass(child.cssClass);
        }
        if (child.tooltip) {
            tabBtn.attr("title", child.tooltip);
        }
        if (tabIndex === 0) {
            tabBtn.addClass("active");
            pageWrap.addClass("active");
        }

        tabBtn.on("click", () => {
            header.children(".layout-tab-btn").removeClass("active");
            body.children(".layout-tab-page").removeClass("active");
            tabBtn.addClass("active");
            pageWrap.addClass("active");
        });
        header.append(tabBtn);
    }

    public createWindow(ctrl:Control):JQuery 
    {
        if (this.profileManager)
            return $(`<div id="window-dock-${ctrl.content.replace(/ /g,"-")}" style="display:none;"></div>`)
        else 
            return $(`<div id="window-dock-${ctrl.content.replace(/ /g,"-")}" style="background-color:black;color:white;border: 1px solid white;">Ancora per '${ctrl.content}'</div>`)
    }

    public createButton(ctrl:Control):JQuery {
        let style = "";
        let cls = "";
        if (ctrl.style) {
            switch (ctrl.style) {
                case "blue":
                    cls += "bluebutton ";                    
                    break;
                case "red":
                    cls += "redbutton ";
                    break;
                case "green":
                    cls += "greenbutton ";
                    break;
                case "yellow":
                    cls += "yellowbutton ";
                    break;
                case "":
                    break;
                default:
                    EvtScriptEmitPrint.fire({owner:"Layout", message: "Bottone con stile invalido: " + ctrl.content})
                    break;
            }
        }
        if (ctrl.color) {
            style+= "color:"+ctrl.color+";";
        }
        if (ctrl.background) {
            style+= "background-color:"+ctrl.background+";";
        }
        if (ctrl.x) {
            style+= "left:"+ctrl.x+"px !important;";
        }
        if (ctrl.y) {
            style+= "top:"+ctrl.y+"px !important;";
        }
        if (ctrl.w) {
            if (ctrl.w != 160) {
                // hack todo
                style+= "width:"+ctrl.w+"px !important;";
            }
        }
        if (ctrl.h) {
            style+= "height:"+ctrl.h+"px !important;";
        }
        if (ctrl.position) {
            style+= "position:"+(ctrl.position == Position.Absolute ? "absolute":"relative")+" !important;";
            if (ctrl.position == Position.Fill) {
                style+= "flex: 1;";
            }
        }

        if ((ctrl.stack == Direction.None) || !ctrl.stack) {
            style+= "clear:both !important;";
        }

        switch (ctrl.stack) {
            case Direction.Right:
                style+= "text-align:right !important;";
                break;
            case Direction.Left:
                style+= "text-align:left !important;";
                break;
            default:
                style+= "text-align:center !important;";
        }

        if (ctrl.css) {
            style+= ctrl.css + ";";
        }

        const btn = `<button tabindex="-1" style="${style}" class="${cls}"><div class="ui-control-content" style="white-space: pre;">${this.createContent(ctrl,true)}</div></button>`;
        const b = $(btn);
        if (ctrl.commands) {
            const index = [...this.controls.keys()].indexOf(ctrl);
            if (ctrl.is_script) {
                let cmd = parseScriptVariableAndParameters(ctrl.commands, {} as any);
                let scr = this.scripting.makeScript("button "+index, cmd, "");
                this.scripts.set(index, scr);
                b.click(()=>{
                    this.scripts.get(index)();
                });
            } else {
                b.click(()=>{
                    let cmd = parseScriptVariableAndParameters(ctrl.commands, {} as any, true, this.scripting);
                    this.cmdInput.sendCmd(cmd,true, false);
                });
            }
        }
        return b;
    }

    public createDropDownButton(ctrl:Control):JQuery {
        let style = "";
        let cls = "";
        if (ctrl.style) {
            switch (ctrl.style) {
                case "blue":
                    cls += "bluebutton ";                    
                    break;
                case "red":
                    cls += "redbutton ";
                    break;
                case "green":
                    cls += "greenbutton ";
                    break;
                case "yellow":
                    cls += "yellowbutton ";
                    break;
                case "":
                    break;
                default:
                    EvtScriptEmitPrint.fire({owner:"Layout", message: "Bottone con stile invalido: " + ctrl.content})
                    break;
            }
        }
        if (ctrl.color) {
            style+= "color:"+ctrl.color+";";
        }
        if (ctrl.background) {
            style+= "background-color:"+ctrl.background+";";
        }
        if (ctrl.x) {
            style+= "left:"+ctrl.x+"px !important;";
        }
        if (ctrl.y) {
            style+= "top:"+ctrl.y+"px !important;";
        }
        if (ctrl.w) {
            if (ctrl.w != 160) {
                // hack todo
                style+= "width:"+ctrl.w+"px !important;";
            }
        }
        if (ctrl.h) {
            style+= "height:"+ctrl.h+"px !important;";
        }
        if (ctrl.position) {
            style+= "position:"+(ctrl.position == Position.Absolute ? "absolute":"relative")+" !important;";
            if (ctrl.position == Position.Fill) {
                style+= "flex: 1;";
            }
        }

        if ((ctrl.stack == Direction.None) || !ctrl.stack) {
            style+= "clear:both !important;";
        }

        switch (ctrl.stack) {
            case Direction.Right:
                style+= "text-align:right !important;";
            case Direction.Left:
                style+= "text-align:left !important;";
            default:
                style+= "text-align:center !important;";
        }

        if (ctrl.css) {
            style+= ctrl.css + ";";
        }

        const btn = `<button tabindex="-1" style="${style}" class="${cls}"><div class="ui-control-content" style="white-space: pre;">${this.createContent(ctrl,true)}</div></button>`;
        const b = $(btn);
        
        if (ctrl.commands) {
            let layout = this.layout || {} as any
            b.click((e)=>{
                let controlCommands:string[] = [];
                let controlCommandsValues:string[]  = [];

                if (ctrl.is_script) {
                    const realName = this.parseVariables(ctrl.commands)[0];
                    if (!this.variableChangedMap.has(realName)) this.variableChangedMap.set(realName, []);
                    if (this.variableChangedMap.get(realName).indexOf(ctrl)==-1)
                        this.variableChangedMap.get(realName).push(ctrl);
    
                    const optionsVar = ctrl.commands
                    if (!optionsVar) {
                        EvtScriptEmitPrint.fire({owner:"Layout", message: "Bottone multiopzione script manca la variabile per le opzioni in commands: " + ctrl.content})
                    }
                    const cOptVar = this.scripting.getVariableValue(optionsVar)
                    if (cOptVar) {
                        if (typeof cOptVar == "object" && cOptVar.constructor === Array) {
                            for (const iterator of cOptVar) {
                                controlCommands.push(iterator.toString())
                                controlCommandsValues.push(iterator.toString())
                            }
                        } else if (typeof cOptVar == "object" && cOptVar.constructor != Array) {
                            for (const key in cOptVar) {
                                if (Object.prototype.hasOwnProperty.call(cOptVar, key)) {
                                    const element = cOptVar[key];
                                    controlCommands.push(key.toString())
                                    controlCommandsValues.push(element.toString())
                                }
                            }
                        } else if (typeof cOptVar != "string" && Symbol.iterator in Object(cOptVar)) {
                            for (const it of cOptVar) {
                                controlCommands.push(it.toString())
                                controlCommandsValues.push(it.toString())
                            }
                        } else {
                            controlCommands.push(ctrl.commands)
                            controlCommandsValues.push(cOptVar.toString())
                        }
                    } else {
                        controlCommands.push(ctrl.commands)
                        controlCommandsValues.push("???")
                    }
                } else {
                    controlCommands = ctrl.commands.split("|")
                    controlCommandsValues = ctrl.commands.split("|")
                }

                if (!controlCommands.length) {
                    EvtScriptEmitPrint.fire({owner:"Layout", message: "Bottone multiopzione senza valori da mostrare: " + ctrl.content})
                }

                const cmdIndex = [...this.controls.keys()].indexOf(ctrl);
                var offset = b.offset();
                var posY = offset.top - $(window).scrollTop();
                var posX = offset.left - $(window).scrollLeft();
                
                let btnCnt = 0;
                let cmds = controlCommands;
                let cmdsval = controlCommandsValues;

                let col = ctrl.color ? ctrl.color : layout.color ? layout.color : "white"
                let bckc = ctrl.background ? ctrl.background : layout.background ? layout.background : "#00000077";
                
                let dropdownStyle = ""
                if (ctrl.color) {
                    dropdownStyle+= "color:"+ctrl.color+";";
                }
                if (ctrl.background) {
                    dropdownStyle+= "background-color:"+ctrl.background+";";
                }

                let cmdBtns = cmds.map(v => {
                    return `<button id="ctrl-${cmdIndex}-btn${btnCnt++}" style="display:block;width:100%;${dropdownStyle}"><div class="ui-control-content"><span>&nbsp;${v}&nbsp;</span></div></button>`;
                })
                let popup = $(`<div tabindex='0' class="ui-control-content" style='${ctrl.css};padding:1px;border-radius: 3px;box-shadow: 0 0 3px #00000077;z-index:1999;background-color:${bckc};color:${col};display:none;white-space:normal;'>${cmdBtns.join("\n")}</div>`);
                popup.on("blur", (ev) => {
                    if ((ev.originalEvent as FocusEvent).relatedTarget && popup.find((ev.originalEvent as FocusEvent).relatedTarget as Element).length) {
                        return;
                    }
                    setTimeout(() => popup.remove(), 100);
                })
                for (let I = 0; I < btnCnt; I++) {
                    let index = I;
                    $(`#ctrl-${cmdIndex}-btn${I}`, popup).click(() => {
                        let cmd = parseScriptVariableAndParameters(cmdsval[index], {} as any, true, this.scripting);
                        this.cmdInput.sendCmd(cmd,true, false);
                        popup.remove()
                    })
                }
                popup.insertAfter(b);
                popup.css("position", "fixed");
                popup.css("min-width", b.width()+"px");
                popup.show(0, () => {
                    if (posX < 2) posX = 2;
                    if (posY < 2) posY = 2;

                    let top = posY;
                    let left = posX;

                    let h = popup.height();
                    let w = popup.width();

                    if (posX + w > window.visualViewport.width) {
                        left = posX - w
                    }

                    if (posY + h + b.outerHeight() > window.visualViewport.height) {
                        top = posY - h
                    } else {
                        top += b.outerHeight()
                    }

                    var o = {
                        left: left,
                        top: top
                    };

                    popup.offset(o);
                    popup.focus();
                });
            });
        }
        return b;
    }

    public createPanel(ctrl:Control):JQuery {
        let containerStyle = "";
        let style = "";
        let cls = "";
        if (ctrl.style) {
            switch (ctrl.style) {
                case "blue":
                    cls += "bluepanel ";                    
                    break;
                case "red":
                    cls += "redpanel ";
                    break;
                case "green":
                    cls += "greenpanel ";
                    break;
                case "yellow":
                    cls += "yellowpanel ";
                    break;
                case "":
                    break;
                default:
                    EvtScriptEmitPrint.fire({owner:"Layout", message: "Pannello con stile invalido: " + ctrl.content})
                    break;
            }
        }
        if (ctrl.color) {
            style+= "color:"+ctrl.color+" !important;";
        }
        if (ctrl.background && !ctrl.gauge) {
            style+= "background-color:"+ctrl.background+" !important;";
        }
        if (ctrl.x) {
            style+= "left:"+ctrl.x+"px !important;";
        }
        if (ctrl.y) {
            style+= "top:"+ctrl.y+"px !important;";
        }
        if (ctrl.w) {
            style+= "width:"+ctrl.w+"px !important;";
        }
        if (ctrl.h) {
            style+= "height:"+ctrl.h+"px !important;";
        }
        if (ctrl.position) {
            style+= "position:"+(ctrl.position == Position.Absolute ? "absolute":"relative")+" !important;";
            if (ctrl.position == Position.Fill) {
                style+= "flex: 1;";
                containerStyle+= "width: 100%;height: 100%;";
            }
        }
        
        let align = "text-align:center;"
            
        if (ctrl.stack != Direction.None && ctrl.stack) {
            containerStyle += "font-family:inherit;"
            containerStyle += "font-size:inherit;"
            containerStyle += "font-weight:inherit;"
            containerStyle += "color:inherit;"

            containerStyle+= "display:flex !important;";
            if (ctrl.stack == Direction.Left) {
                containerStyle+= "flex-direction: row;";
                align = "text-align:left;"
            }
            else if (ctrl.stack == Direction.Right) {
                containerStyle+= "flex-direction: row-reverse;";
                align = "text-align:right;"
            }
            else if (ctrl.stack == Direction.Top) {
                containerStyle+= "flex-direction: column;";
            }
            else if (ctrl.stack == Direction.Down) {
                containerStyle+= "flex-direction: column-reverse;";
            }
        }

        style += align;

        if (ctrl.stack == Direction.None) {
            style+= "clear:both !important;";
        } else if (ctrl.stack && ctrl.stack <= Direction.Right) {
            style+=(ctrl.stack == Direction.Left ? "float:left !important;" :"float:right !important;");
        }

        if (ctrl.css) {
            style+= ctrl.css +";";
        }

        if (ctrl.commands) {
            style += "cursor:pointer;"
        }

        const btn = `<div tabindex="-1" style="${style}" class="${cls}"><div class="ui-control-content" style="white-space: pre;${containerStyle}">${this.createContent(ctrl,true)}</div></div>`;
        const b = $(btn);
        if (ctrl.commands) {
            const index = [...this.controls.keys()].indexOf(ctrl);
            if (ctrl.is_script) {
                let cmd = parseScriptVariableAndParameters(ctrl.commands, {} as any);
                let scr = this.scripting.makeScript("panel "+index, cmd, "");
                this.scripts.set(index, scr);
                b.click(()=>{
                    this.scripts.get(index)();
                });
            } else {
                b.click(()=>{
                    let cmd = parseScriptVariableAndParameters(ctrl.commands, {} as any, true, this.scripting);
                    this.cmdInput.sendCmd(cmd,true, false);
                });
            }
        }
        return b;
    }

    splitOutsideBrackets(str: string, delimiter: string, bracketOpen="(", bracketClose=")"): string[] {
        let result: string[] = [];
        let current: string = '';
        let insideBrackets = 0;
        let i = 0;
    
        while (i < str.length) {
            if (str[i] === bracketOpen) {
                insideBrackets++;
            } else if (str[i] === bracketClose) {
                insideBrackets--;
            }
    
            if (insideBrackets === 0 && 
                (delimiter.length === 1 ? str[i] === delimiter : str.substring(i, i + delimiter.length) === delimiter)) {
                result.push(current);
                current = '';
                i += delimiter.length - 1; // Skip the delimiter
            } else {
                current += str[i];
            }
            i++;
        }
    
        result.push(current);
        return result;
    }

    splitNotBetween(str: string, delimiter: string[], excluded:string[]): string[] {
        let result: string[] = [];
        let current: string = '';
        let insideExclude = 0;
        let i = 0;
    
        let excludeState:any = {
        }

        for (const exc of excluded) {
            excludeState[exc] = false
        }

        let shouldExclude = () => {
            let ret = false
            Object.values(excludeState).map(v => (ret ||= v as boolean))
            return ret
        }

        while (i < str.length) {
            if (!excludeState[str[i]] && excluded.indexOf(str[i]) != -1) {
                excludeState[str[i]] = true;
            } else if (excludeState[str[i]] && excluded.indexOf(str[i]) != -1) {
                excludeState[str[i]] = false;
            }
    
            let isDelimiter = (pos:number) => {
                for (const del of delimiter) {
                    if (str.substring(pos, pos + del.length) === del) {
                        return del.length
                    }    
                }
                return 0
            }
            let skip = 0
            if (!shouldExclude() && 
                (skip = isDelimiter(i))) {
                result.push(current);
                current = '';
                i += skip - 1; // Skip the delimiter
            } else {
                current += str[i];
            }
            i++;
        }
    
        result.push(current);
        return result;
    }
    
    pad(ret: string, padLength: number): string {
        if (ret.match(/\%c/i)) {
            let rx = new RegExp(/\%color\([^\)]+?\)|\%c\d\d\d\d|\%closecolor|\%cc/gi)
            let match: RegExpExecArray | null;
            const matchRanges: Array<[number, number]> = [];
            let extraCharCount = 0
            while ((match = rx.exec(ret)) !== null)
            {
                matchRanges.push([match.index, match.index + match[0].length]);
                extraCharCount += match[0].length; 
            }
            let result = ret.split('');
            let count = 0
            for (let i = 0; i < result.length; i++) {
                let inMatch = false; 
                for (const range of matchRanges) {
                    if (i >= range[0] && i < range[1]) {
                        inMatch = true; break; 
                    } 
                }
                if (!inMatch) {
                    count++;
                    // Remove characters past the maxCount
                    if (count > Math.abs(padLength)) {
                        result.splice(i, 1);
                        i--; // Adjust index due to removal
        
                        // Adjust match ranges
                        for (let j = 0; j < matchRanges.length; j++) {
                            if (i < matchRanges[j][0]) {
                                matchRanges[j][0]--;
                                matchRanges[j][1]--;
                            }
                        }
                    }
                }
            }
            ret = result.join("")
            if (padLength>0) {
                padLength += extraCharCount
                return ret.padStart(padLength, ' ');
            } else {
                padLength = Math.abs(padLength - extraCharCount)
                return ret.padEnd(padLength, ' ');
            }
        } else {
            if (padLength>0) {
                return ret.substring(0,padLength).padStart(padLength, ' ');
            } else {
                padLength = Math.abs(padLength)
                return ret.substring(0,padLength).padEnd(padLength, ' ');
            }
        }
    }

    replaceExpression = (ctrl:Control, parseVariable:boolean, s:string, sthis:any, targetMap:Map<string, Control[]> = this.variableChangedMap)=>{
        let params = this.splitOutsideBrackets(s, ",");
        if (params.length > 4) {
            EvtScriptEmitPrint.fire({owner:"Layout", message:"Espressione non valida nel template di: " + ctrl.content})
            return "?"
        }
        let expression=params[0];
        let compare = null;
        let compareOP = (v1:any,v2:any)=>v1==v2;
        if (expression.indexOf("==")!=-1) {
            compare = expression.split("==")[1];
            expression = expression.split("==")[0];
        }
        if (expression.indexOf("!=")!=-1) {
            compare = expression.split("!=")[1];
            expression = expression.split("!=")[0];
            compareOP = (v1:any,v2:any)=>v1!=v2;
        }
        if (expression.indexOf("&lt;=")!=-1) {
            compare = expression.split("&lt;=")[1];
            expression = expression.split("&lt;=")[0];
            compareOP = (v1:any,v2:any)=>parseFloat(v1)<=parseFloat(v2);
        }
        if (expression.indexOf("&gt;=")!=-1) {
            compare = expression.split("&gt;=")[1];
            expression = expression.split("&gt;=")[0];
            compareOP = (v1:any,v2:any)=>parseFloat(v1)>=parseFloat(v2);
        }
        if (expression.indexOf("&lt;")!=-1) {
            compare = expression.split("&lt;")[1];
            expression = expression.split("&lt;")[0];
            compareOP = (v1:any,v2:any)=>parseFloat(v1)<parseFloat(v2);
        }
        if (expression.indexOf("&gt;")!=-1) {
            compare = expression.split("&gt;")[1];
            expression = expression.split("&gt;")[0];
            compareOP = (v1:any,v2:any)=>parseFloat(v1)>parseFloat(v2);
        }
        if (isNumeric(compare)) {
            compare = Number(compare);
        }
        expression=expression.trim().replaceAll("&amp;","&")
        let val = this.evalExpression(expression, sthis); // this.getSubExpression(sthis, variable);
        if (parseVariable) {
            let vars = this.parseVariables(expression)
            for (const variable of vars) {
                const realName = variable;
                if (!targetMap.has(realName)) targetMap.set(realName, []);
                if (targetMap.get(realName).indexOf(ctrl)==-1)
                    targetMap.get(realName).push(ctrl);
            }
        }
        if (params.length>2) {
            let ret
            if (compare) {
                ret = ((compareOP(val,compare)) ? params[1] : params[2]);
            } else {
                ret = (val) ? params[1] : params[2];
            }
            ret = (ret==undefined?"-":ret).toString()
            if (params.length == 4) {
                ret = this.pad(ret, parseInt(params[3]))
            }
            return ret
        } else if (params.length==2) {
            let ret:string = val
            ret = (ret==undefined?"-":ret).toString()
            ret = this.pad(ret, parseInt(params[1]))
            return ret
        } else {
            return (compare ? (compareOP(val,compare)) : val);
        }
    };

    private resolveTemplate(ctrl: Control, template: string, parseVariable: boolean, targetMap: Map<string, Control[]>): string {
        let content = template || "";
        let sthis = this.getScriptThis();
        let varPos = -1;
        let skip = 0;
        while ((varPos = content.lastIndexOf("%(")) != -1 ||
               (varPos = content.lastIndexOf("%var(")) != -1) {
            skip = content[varPos + 1] == "(" ? 1 : 4;
            varPos += skip;
            let openBracket = 0;
            let endPos = -1;
            for (let index = varPos; index < content.length; index++) {
                if (content[index] == "(") openBracket++;
                if (content[index] == ")") openBracket--;
                if (openBracket == 0) {
                    endPos = index;
                    break;
                }
            }

            let replacement = null;
            if (endPos > -1 && endPos != varPos) {
                replacement = this.replaceExpression(
                    ctrl,
                    parseVariable,
                    content.substring(varPos + 1, endPos),
                    sthis,
                    targetMap
                );
            } else {
                EvtScriptEmitPrint.fire({owner: "Layout", message: "Espressione non valida nel template: " + template});
                break;
            }
            replacement = replacement ?? "";
            content = content.substring(0, varPos - skip) + replacement + content.substring(endPos + 1);
        }
        return content;
    }

    createContent(ctrl: Control, parseVariable:boolean) {
        let content = ctrl.content || "";
        let sthis = this.getScriptThis();
        let varPos = -1;
        let skip = 0
        while ((varPos = content.lastIndexOf("%("))!=-1 ||
               (varPos = content.lastIndexOf("%var("))!=-1) {
            
            skip = content[varPos+1] == "(" ? 1 : 4
            varPos+= skip;
            let openBracket = 0;
            let endPos = -1;
            for (let index = varPos; index < content.length; index++) {
                if (content[index]=="(") openBracket++;
                if (content[index]==")") openBracket--;
                if (openBracket == 0) {
                    endPos = index;
                    break;
                }
            }

            let replacement = null;
            if (endPos>-1 && endPos!=varPos) {
                replacement = this.replaceExpression(
                    ctrl,
                    parseVariable,
                    content.substring(varPos+1, endPos),
                    sthis
                )
            } else {
                EvtScriptEmitPrint.fire({owner:"Layout", message:"Espressione non valida nel template: " + ctrl.content})
                break;
            }
            replacement = replacement ?? "?"
            content = content.substring(0,varPos-skip) + replacement + content.substring(endPos+1);
        }

        content = rawToHtml(content);
        content = content.replaceAll("\n","<br>")
        
        let needClose = false
        let lastColor = parseColorToken("%c0000")
        content = content.replace(/\%color\([^\)]+?\)|\%c\d\d\d\d|\%closecolor|\%cc/gi,(s,a)=>{
            let prefix = needClose ? "</span>" : ""
            if (s.startsWith("%cc") || s.startsWith("%closecolor")) {
                needClose = false
                return prefix
            } else if (s.startsWith("%color")) {
                let colorStr = s.substring(7, s.length-1);
                let params = colorStr.split(",");
                needClose = true
                return prefix + colorize.apply(this, [undefined, ...params, true]);
            } else {
                let token = parseColorToken(s)
                let ret = "?"
                if (token) {
                    if (lastColor && s[1] == 'c') {
                        token.blink ||= lastColor.blink
                        token.underline ||= lastColor.underline
                        token.bold ||= lastColor.bold
                    }
                    lastColor = token
                    ret = colorize.apply(this, [
                        undefined,
                        token.color,
                        ((token.background == "#000000" && s[1] == 'c') ? "transparent" : token.background),
                        token.bold,
                        token.underline,
                        token.blink,
                        true
                    ]);
                }
                needClose = true
                return prefix + ret
            }
        });

        if (needClose) {
            content += "</span>"
        }

        return content;
    }

    scriptThis:any = null;
    private createScriptThis() {
        let sthis = Object.assign({}, this.scripting.getScriptThis());
        sthis = Object.assign(sthis, {api: API.functions ?? {}});
        sthis = Object.assign(sthis, {custom: API.private ?? {}});
        this.scriptThis = sthis
        return sthis
    }

    private getScriptThis() {
        return this.scriptThis || this.createScriptThis();
    }

    public async loadBaseLayout(prof:Profile) {
        let ly = null;
        try {
            ly = await $.ajax(LayoutManager.getBaseLayoutUrl() + "?rnd=" + Math.random());
        } catch {
            ly = await $.ajax("./baseLayout.json?rnd=" + Math.random());
        }
        if ((denyClientVersion(ly))) {
            Messagebox.Show("Errore", `E' impossibile caricare questa versione.\nE' richiesta una versione piu' alta del client.\n\nAggiorna il client che usi per poter usare questa configurazione.\n\n<a href="https://temporasanguinis.github.io/TS2-Client/" target="_blank">Scarica l'ultima versione da qui</a>`)
            return;
        }
        if (ly) {
            prof.layout = ly;
            return;
        }
        this.createLayout(prof);
        prof.layout.color = "#bbbbbb"
        for (const p of prof.layout.panes) {
            p.background = "rgb(21 106 167 / 77%);";
        }
        prof.layout.items.push({
            paneId: "column-right-top",
            type: ControlType.Window,
            position: Position.Relative,
            content: "Social",
            is_script: true
        });
        prof.layout.items.push({
            paneId: "column-right-bottom",
            type: ControlType.Window,
            position: Position.Relative,
            content: "Mapper",
            is_script: true
        });
        prof.layout.items.push({
            id: "btnrow1",
            paneId: "column-left-top",
            type: ControlType.Panel,
            css: "margin:0;display:flex;flex-direction:column;",
            stack: Direction.Left,
            content: "",
        });
        prof.layout.items.push({
            id: "btnrow2",
            paneId: "column-left-top",
            type: ControlType.Panel,
            css: "margin:0;display:flex;flex-direction:column;",
            stack: Direction.Left,
            content: "",
        });
        prof.layout.items.push({
            id: "btnrow3",
            paneId: "column-left-top",
            type: ControlType.Panel,
            css: "margin:0;display:flex;flex-direction:column;",
            stack: Direction.Left,
            content: "",
        });
        prof.layout.items.push({
            id: "btnrow4",
            paneId: "column-left-top",
            type: ControlType.Panel,
            css: "margin:0;display:flex;flex-direction:column;",
            stack: Direction.Left,
            content: "",
        });
        prof.layout.items.push({
            id: "btnrow5",
            paneId: "column-left-top",
            type: ControlType.Panel,
            css: "margin:0;display:flex;flex-direction:column;",
            stack: Direction.Left,
            content: "",
        });
        prof.layout.items.push({
            id: "btnrow6",
            paneId: "column-left-top",
            type: ControlType.Panel,
            css: "margin:0;display:flex;flex-direction:column;",
            stack: Direction.Left,
            content: "",
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow6",
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            type: ControlType.Button,
            content: `AutoKill%color(black)%var(autokill,%color(white) ON,%color(black) OFF)`,
            commands: "autokill",
            checkbox: "autokill",
            tooltip: "Uccidi a vista",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow6",
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            type: ControlType.Button,
            content: `SelfSanc%color(black)%var(selfsanc,%color(white) ON,%color(black) OFF)`,
            commands: "selfsanc",
            checkbox: "selfsanc",
            tooltip: "Tieni sancato se stesso",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow6",
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            type: ControlType.Button,
            content: `SelfShield%color(black)%var(selfshield,%color(white) ON,%color(black) OFF)`,
            commands: "selfshield",
            checkbox: "selfshield",
            tooltip: "Tieniti scudato",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow4",
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            type: ControlType.Button,
            content: `AutoGroup%color(black)%var(autogroup,%color(white) ON,%color(black) OFF)`,
            commands: "autogroup",
            checkbox: "autogroup",
            tooltip: "Nel momento quando qualcuno inizia a seguirti lo grupperai automaticamente",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow4",
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            type: ControlType.Button,
            content: `AutoOrder%color(black)%var(autoorder,%color(white) ON,%color(black) OFF)`,
            commands: "autoorder",
            checkbox: "autoorder",
            tooltip: "Appena entri in gruppo il client ascoltera' gli ordini del capogruppo",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow4",
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            type: ControlType.Button,
            content: `AutoFollow%color(black)%var(autofollow,%color(white) ON,%color(black) OFF)`,
            commands: "autofollow",
            checkbox: "autofollow",
            tooltip: "Segue in stagni e portali automaticamente",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow5",
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            type: ControlType.Button,
            content: `AutoLoot%color(black)%var(autoloot,%color(white) ON,%color(black) OFF)`,
            commands: "autoloot",
            checkbox: "autoloot",
            tooltip: "Raccoglie soldi e altro automaticamente dai corpi morti",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow5",
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            type: ControlType.Button,
            content: `Antispalm%color(black)%var(antispalm,%color(white) ON,%color(black) OFF)`,
            commands: "antispalm",
            checkbox: "antispalm",
            tooltip: "Cambia scudi automaticamente se vede che si sta spalmando su uno scudo elementale (o ci sono draghi vicino)",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow5",
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            type: ControlType.Button,
            content: `AutoArmi%color(black)%var(autoarmi,%color(white) ON,%color(black) OFF)`,
            commands: "autoarmi",
            checkbox: "autoarmi",
            tooltip: "Cambia le armi automaticamente se vede che non colpiscono",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow1",
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            type: ControlType.Button,
            content: `Autoassist%color(black)%var(autoassist,%color(white) ON,%color(black) OFF)`,
            commands: "autoassist",
            checkbox: "autoassist",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow1",
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            type: ControlType.Button,
            content: `AutoStop%color(black)%var(autostop,%color(white) ON,%color(black) OFF)`,
            commands: "autostop",
            checkbox: "autostop",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow2",
            type: ControlType.Button,
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            content: `AutoBash%color(black)%var(autobash,%color(white) ON,%color(black) OFF)`,
            commands: "autobash",
            checkbox: "autobash",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow2",
            type: ControlType.Button,
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            content: `AutoStab%color(black)%var(autostab,%color(white) ON,%color(black) OFF)`,
            commands: "autostab",
            checkbox: "autostab",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow2",
            type: ControlType.Button,
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            content: `AutoFury%color(black)%var(autofury,%color(white) ON,%color(black) OFF)`,
            commands: "autofury",
            checkbox: "autofury",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow1",
            type: ControlType.Button,
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            content: `AutoRescue%color(black)%var(autorescue,%color(white) ON,%color(black) OFF)`,
            commands: "autorescue",
            checkbox: "autorescue",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow3",
            type: ControlType.Button,
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            content: `AutoCast%color(black)%var(autocast,%color(white) ON,%color(black) OFF)`,
            commands: "autocast",
            checkbox: "autocast",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow3",
            type: ControlType.Button,
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            content: `AutoCleric%color(black)%var(autocleric,%color(white) %var(aclMinimum)%,%color(black) OFF)`,
            commands: "autocleric",
            checkbox: "autocleric",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            parent: "btnrow3",
            type: ControlType.Button,
            style:"",
            css:"flex:1;white-space:pre;margin:2px;",
            content: `AutoSanc%color(black)%var(autosanc,%color(white) ON,%color(black) OFF)`,
            commands: "autosanc",
            checkbox: "autosanc",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-top",
            type: ControlType.Panel,
            style:"",
            content: `%color(lightgray) Divini:%closecolor %color(yellow)%var(TSSigDivini,5)%closecolor  PQ/h:  %color(white) %var(_stat_pqh,4)%closecolor   MXP/h:%color(white)  %var(_stat_xph,6)%closecolor
%color(lightgray) Aria:  %closecolor %color(white)%var(TSSigAria,5)%closecolor  5 min: %color(yellow) %var(_stat_pq5m,4)%closecolor   5 min:%color(green)  %var(_stat_xp5m,6)%closecolor
%color(lightgray) Acqua: %closecolor %color(lightblue)%var(TSSigAcqua,5)%closecolor  15 min:%color(yellow) %var(_stat_pq15m,4)%closecolor   15 min:%color(green) %var(_stat_xp15m,6)%closecolor
%color(lightgray) Terra: %closecolor %color(brown)%var(TSSigTerra,5)%closecolor  1 ora: %color(yellow) %var(_stat_pq1h,4)%closecolor   1 ora:%color(green)  %var(_stat_xp1h,6)%closecolor
%color(lightgray) Fuoco: %closecolor %color(red)%var(TSSigFuoco,5)%closecolor  Sess.: %color(yellow) %var(_stat_pqsess,4)%closecolor   Sess.:%color(green)  %var(_stat_xpsess,6)%closecolor
%color(yellow) Gold:%closecolor %color(yellow)%var(TSGoldK,7)%closecolor  %color(orange)Bank:%closecolor%color(orange)%var(TSBankK,7)%closecolor`,
            css: "background-color:rgba(0,0,0,0.3);box-shadow: 0px 0px 1px 1px rgba(0,0,255,0.3);color:lightgray;",
            stack: Direction.None
        });
        prof.layout.items.push({
            paneId: "row-bottom-left",
            color: "rgb(255, 255, 255)",
            type: ControlType.Panel,
            content: `%var(TSPersonaggio) %color(white)%var(TSHp)/%var(TSMaxHp)%closecolor %var(afk,%color(black)[AFK],)`,
            css:"margin:1px;margin-left:4px;padding:1px;font-size:12px;color:lightgray !important;",
        });
        prof.layout.items.push({
            paneId: "row-bottom-left",
            color: "rgb(255, 255, 255)",
            background: "rgba(0,0,0,0.5)",
            type: ControlType.Panel,
            content: `%var(sancato,%color(white)Sancato,%color(yellow,transparent,true,true,false)NON SANCATO!)%var(scadenzaSanc,%color(yellow,transparent,true,false,true)(!),)`,
            css:"margin:1px;margin-left:3px;padding:1px;font-size:12px;color:lightgray !important;",
        });
        prof.layout.items.push({
            paneId: "row-bottom-left",
            color: "rgb(255, 255, 255)",
            background: "rgba(0,0,0,0.5)",
            type: ControlType.Panel,
            content: `%var(scudato,%color(red)Scudato,%color(yellow,transparent,true,true,false)NON Scudato!)%var(scadenzaScudo,%color(yellow,transparent,true,false,true)(!),)`,
            css:"margin:1px;margin-left:3px;padding:1px;font-size:12px;color:lightgray !important;",
        });
        prof.layout.items.push({
            paneId: "row-bottom-left",
            color: "rgb(35, 200, 35)",
            background: "red",
            type: ControlType.Button,
            content: `%color(white,transparent,true)%var(tankKey): %var(tankPercent<50,%color(yellow,transparent,true,false,true)%var(TSTankCond),%color(white,transparent,true)%var(TSTankCond))`,
            css:"text-align:center;margin:2px;margin-left:3px;padding:1px;font-size:12px;min-width:170px;",
            gauge:"tankPercent,tankMax",
            commands: "if (this.TSTank!=this.TSPersonaggio) send('assist ' + this.tankKey)",
            visible: "TSTank!='*'",
            is_script:true
        });
        prof.layout.items.push({
            paneId: "row-bottom-left",
            color: "rgb(35, 200, 35)",
            background: "black",
            type: ControlType.Button,
            content: `%color(white,transparent,true)%var(mobKey): %var(TSMobCond)`,
            css:"text-align:center;margin:2px;margin-left:3px;padding:1px;font-size:12px;min-width:170px;",
            gauge:"mobPercent,mobMax",
            commands: "send('attack ' + this.mobKey)",
            visible: "TSMob!='*'",
            is_script:true
        });
        prof.layout.items.push({
            paneId: "row-bottom-left",
            color: "rgb(185, 185, 185)",
            background: "rgba(0,0,0,0.5)",
            type: ControlType.Button,
            content: `Spell:(%var(spells))`,
            css:"text-align:center;margin:2px;margin-left:3px;padding:1px;font-size:13px;",
            commands: "attr",
        });
        prof.layout.items.push({
            paneId: "row-bottom-right",
            color: "rgb(255, 255, 255, 0.3)",
            type: ControlType.Button,
            content: `%var(TSSettore==Chiuso,%color(white)Al CHIUSO,%color(black,yellowgreen)All'APERTO)`,
            css:"margin:2px;margin-left:3px;margin-bottom: 0;margin-top: 4px;padding:1px;font-size:12px;",
            commands: `if (this.healtype=="C") { if (this.TSSettore!="Chiuso") { send("cast 'control w' worse") } } else if (this.healtype=="D") { if (this.TSSettore!="Chiuso") { send("cast 'control w' worse") } else { send("bloom") } }`,
            is_script: true
        });
        prof.layout.items.push({
            paneId: "row-bottom-right",
            background: "blue",
            type: ControlType.Button,
            content: `%var(TSPosizione!=In piedi,%color(white)Seduto,%color(yellowgreen)In piedi)`,
            css:"margin:2px;margin-left:3px;margin-bottom: 0;margin-top: 4px;padding:1px;font-size:12px;",
            commands: `if (this.TSPosizione!='In piedi') { send('stand') } else { send('sit') }`,
            is_script: true
        });
        prof.layout.items.push({
            paneId: "row-bottom-right",
            background: "blue",
            type: ControlType.Panel,
            content: `%var(TSLag==+,%color(white)Laggato,%color(yellowgreen)Reattivo)`,
            css:"margin:2px;margin-left:3px;margin-bottom: 0;margin-top: 4px;padding:3px !important;font-size:12px;",
        });
        prof.layout.items.push({
            id: "tick_and_btn",
            paneId: "column-left-bottom",
            type: ControlType.Panel,
            css: "margin:0;",
            stack: Direction.Left,
            content: "",
        });
        prof.layout.items.push({
            id: "mv_and_btn",
            paneId: "column-left-bottom",
            type: ControlType.Panel,
            css: "margin:0;",
            stack: Direction.Left,
            content: "",
        });
        prof.layout.items.push({
            id: "mn_and_btn",
            paneId: "column-left-bottom",
            type: ControlType.Panel,
            css: "margin:0;",
            stack: Direction.Left,
            content: "",
        });
        prof.layout.items.push({
            id: "hp_and_btn",
            paneId: "column-left-bottom",
            type: ControlType.Panel,
            css: "margin:0;",
            stack: Direction.Left,
            content: "",
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            color: "yellow",
            parent: "hp_and_btn",
            h:20,
            w:70,
            type: ControlType.Button,
            stack: Direction.Left,
            position: Position.Relative,
            css:"margin:1px;padding:1px;",
            content: "BLUNT",
            commands: "send('blunt')",
            checkbox: "usiBlunt",
            is_script: true
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            color: "blue",
            parent: "tick_and_btn",
            h:20,
            w:70,
            type: ControlType.Button,
            stack: Direction.Left,
            position: Position.Relative,
            css:"margin:1px;padding:1px;",
            content: "EXTRA",
            commands: "send('extra')",
            checkbox: "usiExtra",
            is_script: true
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            color: "red",
            parent: "mn_and_btn",
            h:20,
            w:70,
            type: ControlType.Button,
            position: Position.Relative,
            stack: Direction.Left,
            css:"margin:1px;padding:1px;",
            content: "SLASH",
            commands: "send('slash')",
            checkbox: "usiSlash",
            is_script: true
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            color: "white",
            parent: "mv_and_btn",
            h:20,
            w:70,
            type: ControlType.Button,
            stack: Direction.Left,
            position: Position.Relative,
            css:"margin:1px;padding:1px;",
            content: "PIERCE",
            commands: "send('pierce')",
            checkbox: "usiPierce",
            is_script: true
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            color: "white",
            background: "#AAAAFF",
            parent: "mv_and_btn",
            h:20,
            w:70,
            type: ControlType.Button,
            stack: Direction.Left,
            position: Position.Relative,
            css:"margin:1px;padding:1px;",
            content: "ImmuCOLD",
            commands: "send('immucold')",
            checkbox: "usiImmuCold",
            is_script: true
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            color: "white",
            background: "#FF9999",
            parent: "tick_and_btn",
            h:20,
            w:70,
            type: ControlType.Button,
            stack: Direction.Left,
            position: Position.Relative,
            css:"margin:1px;padding:1px;",
            content: "ImmuFIRE",
            commands: "send('immufire')",
            checkbox: "usiImmuFire",
            is_script: true
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            parent: "tick_and_btn",
            color: "rgb(221 221 221)",
            css:"margin:1px;padding:1px;font-size:11px;background-color:rgba(255,255,255,0.5) !important; color:black !important;",
            w: 180,
            h:20,
            type: ControlType.Button,
            position: Position.Fill,
            content: `Tick: %var(TickRemaining) sec.`,
            commands: "tick",
            gauge: "TickRemaining,currentTickLenght",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            parent: "mv_and_btn",
            color: "rgb(210 151 90)",
            css:"margin:1px;padding:1px;font-size:11px;background-color:rgba(255,255,255,0.5) !important; color:black !important;",
            w: 180,
            h:20,
            type: ControlType.Button,
            position: Position.Fill,
            content: `Move: %var(TSMov)/%var(TSMaxMov)`,
            commands: "feast",
            gauge: "TSMov,TSMaxMov",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            color: "white",
            background: "#33AA33",
            parent: "hp_and_btn",
            h:20,
            w:70,
            type: ControlType.Button,
            stack: Direction.Left,
            position: Position.Relative,
            css:"margin:1px;padding:1px;",
            content: "ImmuACID",
            commands: "send('immuacid')",
            checkbox: "usiImmuAcid",
            is_script: true
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            parent: "hp_and_btn",
            color: "#33AA33",
            css:"margin:1px;padding:1px;font-size:11px;background-color:rgba(255,0,0,0.5) !important; color:white !important;",
            w: 180,
            h:20,
            type: ControlType.Button,
            position: Position.Fill,
            content: `HP: %var(TSHp)/%var(TSMaxHp)`,
            commands: "heal",
            gauge: "TSHp,TSMaxHp",
            blink: "TSHp<TSMaxHp/4",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            color: "white",
            background: "#4444FF",
            parent: "mn_and_btn",
            h:20,
            w:70,
            type: ControlType.Button,
            stack: Direction.Left,
            position: Position.Relative,
            css:"margin:1px;padding:1px;",
            content: "ImmuELE",
            commands: "send('immuele')",
            checkbox: "usiImmuEle",
            is_script: true
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            parent: "mn_and_btn",
            color: "rgb(129 129 210)",
            css:"margin:1px;padding:1px;font-size:11px;background-color:rgba(0,0,255,0.5) !important; color:white !important;",
            w: 180,
            h:20,
            type: ControlType.Button,
            position: Position.Fill,
            content: `Mana: %var(TSMana)/%var(TSMaxMana)`,
            commands: "cani",
            gauge: "TSMana,TSMaxMana",
            is_script: false
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            type: ControlType.Window,
            position: Position.Relative,
            content: "Gruppo",
        });
        prof.layout.items.push({
            paneId: "column-left-bottom",
            type: ControlType.Window,
            position: Position.Relative,
            content: "Group Tell",
        });
        prof.layout.items.push({
            id: "tap_ui",
            w:150,
            h:150,
            paneId: "row-bottom-right",
            type: ControlType.Panel,
            css: "margin:0;border:0;padding:0;position:absolute;top:-150px;right:0;background-image:url(css/images/clickUI-small.png) !important;opacity:0.7;",
            stack: Direction.None,
            content: "",
            visible: "ClickControls"
        });
        prof.layout.items.push({
            parent: "tap_ui",
            background: "transparent",
            w:40,
            h:40,
            x:5,
            y:5,
            paneId: "row-bottom-right",
            type: ControlType.Button,
            css: "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
            stack: Direction.None,
            content: "",
            commands: "attack",
            tooltip: "Assisti gruppo o attacca il primo mob"
        });
        prof.layout.items.push({
            parent: "tap_ui",
            background: "transparent",
            w:40,
            h:40,
            x:55,
            y:5,
            paneId: "row-bottom-right",
            type: ControlType.Button,
            css: "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
            stack: Direction.None,
            content: "",
            commands: "nord"
        });
        prof.layout.items.push({
            parent: "tap_ui",
            background: "transparent",
            w:40,
            h:40,
            x:105,
            y:5,
            paneId: "row-bottom-right",
            type: ControlType.Button,
            css: "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
            stack: Direction.None,
            content: "",
            commands: "up"
        });
        prof.layout.items.push({
            parent: "tap_ui",
            background: "transparent",
            w:40,
            h:40,
            x:5,
            y:55,
            paneId: "row-bottom-right",
            type: ControlType.Button,
            css: "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
            stack: Direction.None,
            content: "",
            commands: "west"
        });
        prof.layout.items.push({
            parent: "tap_ui",
            background: "transparent",
            w:40,
            h:40,
            x:55,
            y:55,
            paneId: "row-bottom-right",
            type: ControlType.Button,
            css: "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
            stack: Direction.None,
            content: "",
            commands: "stoporfleeorlook",
            tooltip: "Stoppa o flea, o se fuori combat guarda"
        });
        prof.layout.items.push({
            parent: "tap_ui",
            background: "transparent",
            w:40,
            h:40,
            x:105,
            y:55,
            paneId: "row-bottom-right",
            type: ControlType.Button,
            css: "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
            stack: Direction.None,
            content: "",
            commands: "est"
        });
        prof.layout.items.push({
            parent: "tap_ui",
            background: "transparent",
            w:40,
            h:40,
            x:5,
            y:105,
            paneId: "row-bottom-right",
            type: ControlType.Button,
            css: "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
            stack: Direction.None,
            content: "",
            commands: "casta",
            tooltip: "Cura o casta"
        });
        prof.layout.items.push({
            parent: "tap_ui",
            background: "transparent",
            w:40,
            h:40,
            x:55,
            y:105,
            paneId: "row-bottom-right",
            type: ControlType.Button,
            css: "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
            stack: Direction.None,
            content: "",
            commands: "sud"
        });
        prof.layout.items.push({
            parent: "tap_ui",
            background: "transparent",
            w:40,
            h:40,
            x:105,
            y:105,
            paneId: "row-bottom-right",
            type: ControlType.Button,
            css: "position:absolute;margin:0;border:0;border:0 !important;outline:none !important;background-image:none !important;",
            stack: Direction.None,
            content: "",
            commands: "down"
        });
    }

    public createLayout(prof:Profile) {
        let vn = getVersionNumbers(AppInfo.Version)
        prof.layout = {
            "version": LayoutVersion,
            "customized": false,
            requiresClientMajor: vn[0],
            requiresClientMinor: vn[1],
            requiresClientRevision: vn[2],
            panes: [...this.defaultPanes],
            items: []
        }
    }

    public triggerChanged() {
        this.EvtEmitLayoutChanged.fire(this.layout);
    }

    public save() {
        const cp = this.profileManager.getCurrent()
        this.profileManager.saveProfiles(true);
        if (cp) {
            this.layout = this.profileManager.getProfile(cp).layout;
        }
    }

}
