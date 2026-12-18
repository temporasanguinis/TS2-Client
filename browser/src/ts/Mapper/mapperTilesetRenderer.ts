import { ExitDir, ExitType, MapEntityKind, MapPlayerToken, MapRoomEntity, Room, RoomExit, RoomType, Zone } from "./mapper";

export interface TilesetPackConfig {
    label: string;
    inherits?: string;
    background?: string;
    backgroundImage?: string;
    backgroundOpacity?: number;
    gridTint?: string;
    vignette?: string;
    wallTop?: string;
    wallSide?: string;
    wallHighlight?: string;
    corridor?: string;
    corridorEdge?: string;
    path?: string;
    water?: string;
    waterAccent?: string;
    grass?: string;
    grassAccent?: string;
    forestCanopy?: string;
    forestHighlight?: string;
    stone?: string;
    stoneDark?: string;
    wood?: string;
    roof?: string;
    carpet?: string;
    carpetTrim?: string;
    sand?: string;
    torchGlow?: string;
    lavaWater?: boolean;
    mossy?: boolean;
    snowy?: boolean;
    crystals?: boolean;
    underdark?: boolean;
    starfield?: boolean;
    marble?: boolean;
    submerged?: boolean;
    oriental?: boolean;
    cloudy?: boolean;
    wooden?: boolean;
    bridgeColor?: string;
    tiles?: { [roomTypeKey: string]: string | string[] };
}

export interface ZoneBackgroundConfig {
    image: string;
    imageOffset?: { x: number; y: number };
    imageScale?: number;
}

export interface TilesetManifest {
    version?: number;
    defaultPack?: string;
    packs: { [packId: string]: TilesetPackConfig };
    zoneTilesets?: { [zoneKey: string]: string };
    roomTiles?: { [roomIdOrVnum: string]: string };
    zoneBackgrounds?: { [zoneKey: string]: ZoneBackgroundConfig };
}

interface ResolvedPack {
    id: string;
    label: string;
    background: string;
    backgroundImage: string | null;
    backgroundOpacity: number;
    gridTint: string;
    vignette: string;
    wallTop: string;
    wallSide: string;
    wallHighlight: string;
    corridor: string;
    corridorEdge: string;
    path: string;
    water: string;
    waterAccent: string;
    grass: string;
    grassAccent: string;
    forestCanopy: string;
    forestHighlight: string;
    stone: string;
    stoneDark: string;
    wood: string;
    roof: string;
    carpet: string | null;
    carpetTrim: string | null;
    sand: string;
    torchGlow: string;
    lavaWater: boolean;
    mossy: boolean;
    snowy: boolean;
    crystals: boolean;
    underdark: boolean;
    starfield: boolean;
    marble: boolean;
    submerged: boolean;
    oriental: boolean;
    cloudy: boolean;
    wooden: boolean;
    bridgeColor: string;
    tiles: { [roomTypeKey: string]: string[] };
}

export interface RpgRect {
    x: number;
    y: number;
    x2: number;
    y2: number;
    w: number;
    h: number;
}

const ROOM_TYPE_KEYS: { [type: number]: string } = {
    [RoomType.Inside]: "inside",
    [RoomType.Forest]: "forest",
    [RoomType.Field]: "field",
    [RoomType.Water]: "water",
    [RoomType.Mountain]: "mountain",
    [RoomType.Underground]: "underground",
    [RoomType.Street]: "street",
    [RoomType.Crossroad]: "crossroad",
    [RoomType.DeathTrap]: "deathtrap",
    [RoomType.Air]: "air",
    [RoomType.Path]: "path",
    [RoomType.Hills]: "hills",
    [RoomType.City]: "city",
    [RoomType.Mercant]: "mercant",
    [RoomType.Underwater]: "underwater",
    [RoomType.Desert]: "desert",
};

const BUILTIN_MANIFEST: TilesetManifest = {
    version: 1,
    defaultPack: "default",
    packs: {
        default: {
            label: "Classico Fantasy",
            background: "#12100d",
            gridTint: "rgba(210, 175, 115, 0.06)",
            vignette: "rgba(8, 5, 3, 0.46)",
            wallTop: "#5f5345",
            wallSide: "#2e261e",
            wallHighlight: "#8b7b66",
            corridor: "#5c4f41",
            corridorEdge: "#231c15",
            path: "#7e6849",
            water: "#1e4b66",
            waterAccent: "#4689ad",
            grass: "#2c4a26",
            grassAccent: "#436e36",
            forestCanopy: "#1c3819",
            forestHighlight: "#3b6930",
            stone: "#655b4e",
            stoneDark: "#423a32",
            wood: "#6b4729",
            roof: "#7a3b28",
            sand: "#b59660",
            torchGlow: "rgba(255, 176, 74, 0.17)",
            tiles: {},
        },
        castle: {
            label: "Castello Gotico (Dark Battlemap)",
            inherits: "default",
            background: "#0b090d",
            gridTint: "rgba(180, 165, 195, 0.05)",
            vignette: "rgba(4, 2, 7, 0.58)",
            wallTop: "#4b4652",
            wallSide: "#1f1c24",
            wallHighlight: "#787182",
            corridor: "#433e4a",
            corridorEdge: "#17141c",
            path: "#544c4a",
            stone: "#524d59",
            stoneDark: "#322e38",
            wood: "#543422",
            roof: "#3d2a38",
            carpet: "#6e1b24",
            carpetTrim: "#c99b43",
            grass: "#223125",
            grassAccent: "#334736",
            forestCanopy: "#141f17",
            forestHighlight: "#273b2b",
            water: "#182c3d",
            waterAccent: "#315470",
            torchGlow: "rgba(255, 146, 52, 0.25)",
        },
        abyss: {
            label: "Abissale / Vulcanico",
            inherits: "default",
            background: "#0e0505",
            gridTint: "rgba(255, 92, 42, 0.07)",
            vignette: "rgba(20, 2, 2, 0.60)",
            wallTop: "#3d2322",
            wallSide: "#1b0d0d",
            wallHighlight: "#6e3b34",
            corridor: "#38201e",
            corridorEdge: "#170909",
            path: "#522c23",
            stone: "#3e2726",
            stoneDark: "#241414",
            wood: "#3e221b",
            roof: "#4a1b19",
            water: "#c73412",
            waterAccent: "#ffab2e",
            grass: "#3b241a",
            grassAccent: "#5a3524",
            forestCanopy: "#261614",
            forestHighlight: "#52281e",
            sand: "#4a2a20",
            torchGlow: "rgba(255, 72, 20, 0.30)",
            lavaWater: true,
        },
        ruins: {
            label: "Rovine / Cripta Antica",
            inherits: "default",
            background: "#0a0e0b",
            gridTint: "rgba(155, 185, 130, 0.06)",
            vignette: "rgba(4, 10, 6, 0.56)",
            wallTop: "#4b5446",
            wallSide: "#232921",
            wallHighlight: "#717d69",
            corridor: "#454c3e",
            corridorEdge: "#1b1f19",
            path: "#595443",
            stone: "#545b4b",
            stoneDark: "#353b2f",
            wood: "#4c3b28",
            roof: "#424a3a",
            grass: "#2b3e24",
            grassAccent: "#476338",
            forestCanopy: "#1b2b18",
            forestHighlight: "#38522d",
            water: "#1f3c31",
            waterAccent: "#3a6956",
            mossy: true,
            torchGlow: "rgba(154, 212, 128, 0.16)",
        },
        frost: {
            label: "Ghiacci / Montagne Innevate",
            inherits: "default",
            background: "#0b131c",
            gridTint: "rgba(175, 220, 255, 0.07)",
            vignette: "rgba(5, 13, 24, 0.52)",
            wallTop: "#6c8094",
            wallSide: "#324252",
            wallHighlight: "#b3cee6",
            corridor: "#5f7387",
            corridorEdge: "#273542",
            path: "#8fa4b8",
            stone: "#72879c",
            stoneDark: "#495c6e",
            wood: "#5d4c3e",
            roof: "#465e73",
            grass: "#9eb5c7",
            grassAccent: "#d2e4f0",
            forestCanopy: "#25434d",
            forestHighlight: "#9bc2cf",
            water: "#26688a",
            waterAccent: "#9be0fa",
            sand: "#b8cad6",
            snowy: true,
            torchGlow: "rgba(145, 216, 255, 0.18)",
        },
    },
    zoneTilesets: {},
};

function hashInt(n: number): number {
    let x = (n | 0) ^ 0x9e3779b9;
    x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return (x ^ (x >>> 16)) >>> 0;
}

function seededRand(seed: number): () => number {
    let s = seed >>> 0 || 1;
    return () => {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

export class MapperTilesetRenderer {
    private static manifest: TilesetManifest = BUILTIN_MANIFEST;
    private static manifestLoaded = false;
    private static manifestLoading = false;
    private static resolvedPacks = new Map<string, ResolvedPack>();
    private static imageCache = new Map<string, HTMLImageElement>();
    private static listeners = new Set<() => void>();

    private tileCache = new Map<string, HTMLCanvasElement>();
    private lastScaleKey = "";
    private lastPackId = "";

    constructor(private onAssetLoaded?: () => void) {
        if (onAssetLoaded) {
            MapperTilesetRenderer.listeners.add(onAssetLoaded);
        }
        MapperTilesetRenderer.ensureManifestLoaded();
    }

    public destroy() {
        if (this.onAssetLoaded) {
            MapperTilesetRenderer.listeners.delete(this.onAssetLoaded);
        }
        this.tileCache.clear();
    }

    public clearCache() {
        this.tileCache.clear();
    }

    public static ensureManifestLoaded(forceReload: boolean = false): Promise<boolean> {
        if (!forceReload && (this.manifestLoaded || this.manifestLoading)) {
            return Promise.resolve(this.manifestLoaded);
        }
        this.manifestLoading = true;
        return fetch("images/rpg/tilesets/tilesets.json?v=" + Date.now(), { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((data: TilesetManifest | null) => {
                if (data && data.packs && Object.keys(data.packs).length) {
                    this.manifest = {
                        version: data.version ?? 1,
                        defaultPack: data.defaultPack || "default",
                        packs: { ...BUILTIN_MANIFEST.packs, ...data.packs },
                        zoneTilesets: { ...(BUILTIN_MANIFEST.zoneTilesets || {}), ...(data.zoneTilesets || {}) },
                    };
                    this.resolvedPacks.clear();
                    if (forceReload) {
                        this.imageCache.clear();
                    }
                    this.notifyListeners();
                    return true;
                }
                return false;
            })
            .catch(() => {
                // Keep built-in defaults silently if manifest file is absent
                return false;
            })
            .finally(() => {
                this.manifestLoaded = true;
                this.manifestLoading = false;
            });
    }

    public static reloadManifest(): Promise<boolean> {
        this.manifestLoaded = false;
        this.manifestLoading = false;
        return this.ensureManifestLoaded(true);
    }

    private static notifyListeners() {
        for (const cb of this.listeners) {
            try {
                cb();
            } catch {
                // ignore
            }
        }
    }

    public static getAvailablePacks(): { id: string; label: string }[] {
        this.ensureManifestLoaded();
        const packs = this.manifest.packs || BUILTIN_MANIFEST.packs;
        return Object.keys(packs).map((id) => ({
            id,
            label: packs[id].label || id,
        }));
    }

    public getRoomTileOverride(room: Room): string | null {
        MapperTilesetRenderer.ensureManifestLoaded();
        const map = MapperTilesetRenderer.manifest.roomTiles;
        if (!map || !room) return null;
        if (room.vnum != null && map[String(room.vnum)]) return map[String(room.vnum)];
        if (map[String(room.id)]) return map[String(room.id)];
        return null;
    }

    public getZoneBackground(zoneId: number): ZoneBackgroundConfig | null {
        MapperTilesetRenderer.ensureManifestLoaded();
        const bgs = MapperTilesetRenderer.manifest.zoneBackgrounds;
        if (!bgs || !zoneId) return null;
        return bgs[String(zoneId)] || null;
    }

    public resolvePackForZone(zone: Zone | null | undefined, overridePack?: string): ResolvedPack {
        MapperTilesetRenderer.ensureManifestLoaded();
        let packId = "";
        if (overridePack && overridePack !== "auto") {
            packId = overridePack;
        } else if (zone?.tileset) {
            packId = zone.tileset;
        } else if (zone && MapperTilesetRenderer.manifest.zoneTilesets) {
            const zMap = MapperTilesetRenderer.manifest.zoneTilesets;
            packId = zMap[String(zone.id)] || zMap[zone.name] || "";
        }
        if (!packId || !MapperTilesetRenderer.manifest.packs[packId]) {
            packId = MapperTilesetRenderer.manifest.defaultPack || "default";
        }
        return MapperTilesetRenderer.getResolvedPack(packId);
    }

    private static getResolvedPack(packId: string): ResolvedPack {
        const cached = this.resolvedPacks.get(packId);
        if (cached) return cached;

        const packs = this.manifest.packs || BUILTIN_MANIFEST.packs;
        const base = packs["default"] || BUILTIN_MANIFEST.packs["default"];
        const chain: TilesetPackConfig[] = [];
        const visited = new Set<string>();
        let curId: string | undefined = packId;
        while (curId && packs[curId] && !visited.has(curId)) {
            visited.add(curId);
            chain.unshift(packs[curId]);
            curId = packs[curId].inherits;
        }
        if (!visited.has("default")) {
            chain.unshift(base);
        }

        const mergedTiles: { [k: string]: string[] } = {};
        let merged: TilesetPackConfig = { ...base };
        for (const cfg of chain) {
            merged = { ...merged, ...cfg };
            if (cfg.tiles) {
                for (const key of Object.keys(cfg.tiles)) {
                    const val = cfg.tiles[key];
                    mergedTiles[key.toLowerCase()] = Array.isArray(val) ? val : [val];
                }
            }
        }

        const resolved: ResolvedPack = {
            id: packId,
            label: merged.label || packId,
            background: merged.background || "#12100d",
            backgroundImage: merged.backgroundImage || null,
            backgroundOpacity: typeof merged.backgroundOpacity === "number" ? merged.backgroundOpacity : 0.45,
            gridTint: merged.gridTint || "rgba(210, 175, 115, 0.06)",
            vignette: merged.vignette || "rgba(8, 5, 3, 0.46)",
            wallTop: merged.wallTop || "#5f5345",
            wallSide: merged.wallSide || "#2e261e",
            wallHighlight: merged.wallHighlight || "#8b7b66",
            corridor: merged.corridor || "#5c4f41",
            corridorEdge: merged.corridorEdge || "#231c15",
            path: merged.path || "#7e6849",
            water: merged.water || "#1e4b66",
            waterAccent: merged.waterAccent || "#4689ad",
            grass: merged.grass || "#2c4a26",
            grassAccent: merged.grassAccent || "#436e36",
            forestCanopy: merged.forestCanopy || "#1c3819",
            forestHighlight: merged.forestHighlight || "#3b6930",
            stone: merged.stone || "#655b4e",
            stoneDark: merged.stoneDark || "#423a32",
            wood: merged.wood || "#6b4729",
            roof: merged.roof || "#7a3b28",
            carpet: merged.carpet || null,
            carpetTrim: merged.carpetTrim || null,
            sand: merged.sand || "#b59660",
            torchGlow: merged.torchGlow || "rgba(255, 176, 74, 0.17)",
            lavaWater: !!merged.lavaWater,
            mossy: !!merged.mossy,
            snowy: !!merged.snowy,
            crystals: !!merged.crystals,
            underdark: !!merged.underdark,
            starfield: !!merged.starfield,
            marble: !!merged.marble,
            submerged: !!merged.submerged,
            oriental: !!merged.oriental,
            cloudy: !!merged.cloudy,
            wooden: !!merged.wooden,
            bridgeColor: merged.bridgeColor || "#c7ae82",
            tiles: mergedTiles,
        };

        this.resolvedPacks.set(packId, resolved);
        return resolved;
    }

    private getImage(url: string): HTMLImageElement | null {
        if (!url) return null;
        let img = MapperTilesetRenderer.imageCache.get(url);
        if (!img) {
            img = new Image();
            img.onload = () => {
                this.tileCache.clear();
                MapperTilesetRenderer.notifyListeners();
            };
            img.src = url;
            MapperTilesetRenderer.imageCache.set(url, img);
        }
        return img.complete && img.naturalWidth > 0 ? img : null;
    }

    public drawBackground(
        ctx: CanvasRenderingContext2D,
        canvas: HTMLCanvasElement,
        pack: ResolvedPack,
        customBackColor: string | null,
        forExport: boolean
    ) {
        ctx.fillStyle = customBackColor || pack.background;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Optional custom atmospheric background image per tileset pack (cover-fitted)
        if (!customBackColor && pack.backgroundImage) {
            const bgImg = this.getImage(pack.backgroundImage);
            if (bgImg) {
                ctx.save();
                ctx.globalAlpha = Math.max(0.05, Math.min(1, pack.backgroundOpacity));
                const scale = Math.max(canvas.width / bgImg.naturalWidth, canvas.height / bgImg.naturalHeight);
                const dw = bgImg.naturalWidth * scale;
                const dh = bgImg.naturalHeight * scale;
                ctx.drawImage(bgImg, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
                ctx.restore();
            }
        }

        if (!forExport && !customBackColor) {
            ctx.save();
            if (pack.starfield && !pack.backgroundImage) {
                // Atmospheric deep cosmic nebula + delicate fine pinpoint stars
                const neb1 = ctx.createRadialGradient(canvas.width * 0.28, canvas.height * 0.35, 10, canvas.width * 0.32, canvas.height * 0.4, Math.max(canvas.width, canvas.height) * 0.58);
                neb1.addColorStop(0, "rgba(104, 58, 196, 0.20)");
                neb1.addColorStop(0.55, "rgba(38, 62, 145, 0.09)");
                neb1.addColorStop(1, "rgba(6, 6, 20, 0)");
                ctx.fillStyle = neb1;
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                const neb2 = ctx.createRadialGradient(canvas.width * 0.76, canvas.height * 0.68, 10, canvas.width * 0.72, canvas.height * 0.65, Math.max(canvas.width, canvas.height) * 0.48);
                neb2.addColorStop(0, "rgba(44, 138, 184, 0.14)");
                neb2.addColorStop(1, "rgba(6, 6, 20, 0)");
                ctx.fillStyle = neb2;
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                const rand = seededRand(424242);
                for (let i = 0; i < 65; i++) {
                    const sx = rand() * canvas.width;
                    const sy = rand() * canvas.height;
                    const sr = 0.55 + rand() * 0.85;
                    ctx.fillStyle = i % 6 === 0 ? "rgba(175, 228, 255, 0.42)" : "rgba(240, 238, 255, 0.28)";
                    ctx.fillRect(sx, sy, sr, sr);
                }
            } else if (pack.cloudy && !pack.backgroundImage) {
                // Soft painterly sky-dusk gradient + feathered misty cloud banks (no hard ellipses)
                const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
                sky.addColorStop(0, "#182c47");
                sky.addColorStop(0.55, "#264469");
                sky.addColorStop(1, "#3b5878");
                ctx.fillStyle = sky;
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                const rand = seededRand(888111);
                for (let i = 0; i < 10; i++) {
                    const cx = rand() * canvas.width;
                    const cy = rand() * canvas.height;
                    const r = Math.max(canvas.width, canvas.height) * (0.16 + rand() * 0.20);
                    const cg = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
                    cg.addColorStop(0, "rgba(235, 245, 255, 0.13)");
                    cg.addColorStop(0.5, "rgba(210, 230, 250, 0.05)");
                    cg.addColorStop(1, "rgba(210, 230, 250, 0)");
                    ctx.fillStyle = cg;
                    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
                }
            } else if (pack.submerged && !pack.backgroundImage) {
                // Deep ocean caustic light shafts
                const cg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
                cg.addColorStop(0, "rgba(72, 200, 225, 0.14)");
                cg.addColorStop(0.5, "rgba(14, 72, 102, 0.06)");
                cg.addColorStop(1, "rgba(3, 18, 30, 0.25)");
                ctx.fillStyle = cg;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }

            const cx = canvas.width / 2;
            const cy = canvas.height / 2;
            const outerR = Math.max(canvas.width, canvas.height) * 0.78;
            const grad = ctx.createRadialGradient(cx, cy, outerR * 0.18, cx, cy, outerR);
            grad.addColorStop(0, "rgba(255, 240, 210, 0.04)");
            grad.addColorStop(0.65, "rgba(0, 0, 0, 0.14)");
            grad.addColorStop(1, pack.vignette);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.restore();
        }
    }

    public drawLink(
        ctx: CanvasRenderingContext2D,
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        scale: number,
        pack: ResolvedPack,
        isOneWay: boolean,
        isOtherZ: boolean,
        isSelected: boolean,
        selectedColor: string
    ) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const roadWidth = Math.max(2.6, Math.round(3.6 * scale));

        if (isSelected) {
            ctx.strokeStyle = selectedColor;
            ctx.lineWidth = roadWidth + 2.5;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (isOtherZ) {
            if (isOneWay) {
                ctx.setLineDash([Math.max(3, 3 * scale), Math.max(4, 4 * scale)]);
            }
            ctx.strokeStyle = "rgba(150, 150, 165, 0.24)";
            ctx.lineWidth = Math.max(1.4, 1.9 * scale);
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (isOneWay) {
            // Distinctly thinner, lighter, clearly dashed directional one-way line
            const oneWayWidth = Math.max(1.5, 2.0 * scale);
            ctx.globalAlpha = 0.72;
            ctx.setLineDash([Math.max(4, 4.2 * scale), Math.max(4, 4.5 * scale)]);

            ctx.strokeStyle = "rgba(7, 5, 4, 0.78)";
            ctx.lineWidth = oneWayWidth + Math.max(1.4, 1.5 * scale);
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            ctx.strokeStyle = "#e8be62";
            ctx.lineWidth = oneWayWidth;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            ctx.restore();
            return;
        }

        // High-contrast dark obsidian casing so illogical/long links stay razor-sharp
        ctx.strokeStyle = "#070504";
        ctx.lineWidth = roadWidth + Math.max(2.6, 2.8 * scale);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Warm readable bridge core (adapts to pack bridgeColor)
        ctx.strokeStyle = pack.bridgeColor;
        ctx.lineWidth = roadWidth;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Crisp inner highlight line
        ctx.strokeStyle = "rgba(255, 246, 224, 0.35)";
        ctx.lineWidth = Math.max(1, scale * 0.85);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.restore();
    }

    private isWalledRoom(room: Room): boolean {
        const t = room.type ?? RoomType.Inside;
        return (
            t === RoomType.Inside ||
            t === RoomType.Underground ||
            t === RoomType.Mercant ||
            t === RoomType.DeathTrap
        );
    }

    private hasExit(ex: RoomExit | undefined, room: Room): boolean {
        return !!(ex && ex.to_room !== room.id);
    }

    public drawRoomTile(
        ctx: CanvasRenderingContext2D,
        rect: RpgRect,
        room: Room,
        scale: number,
        pack: ResolvedPack,
        drawWalls: boolean,
        selectedExit: RoomExit | null,
        selectedReverseExit: RoomExit | null,
        highContrast: boolean = true,
        sameTypeNeighbors: { n?: boolean; s?: boolean; e?: boolean; w?: boolean } | null = null
    ) {
        const tilePx = Math.max(12, Math.ceil(32 * scale));
        const scaleKey = String(tilePx);
        if (this.lastScaleKey !== scaleKey || this.lastPackId !== pack.id) {
            this.tileCache.clear();
            this.lastScaleKey = scaleKey;
            this.lastPackId = pack.id;
        }

        const roomOverride = this.getRoomTileOverride(room) || "";
        const variant = hashInt(room.id) % 5;
        const rType = room.type ?? RoomType.Inside;
        const exitsMask = this.buildExitsKey(room, selectedExit, selectedReverseExit);
        const colorKey = room.color && room.color !== "rgb(255,255,255)" ? room.color : "";
        const autoMask = sameTypeNeighbors && this.isAutoTileableOutdoor(rType)
            ? `${sameTypeNeighbors.n ? 1 : 0}${sameTypeNeighbors.s ? 1 : 0}${sameTypeNeighbors.e ? 1 : 0}${sameTypeNeighbors.w ? 1 : 0}`
            : "";
        const cacheKey = `${pack.id}|${scaleKey}|${rType}|${variant}|${drawWalls ? 1 : 0}|${exitsMask}|${colorKey}|${room.teleport ? 1 : 0}|${highContrast ? 1 : 0}|${roomOverride}|${autoMask}`;

        let tileCanvas = this.tileCache.get(cacheKey);
        if (!tileCanvas) {
            tileCanvas = this.renderTileToCanvas(tilePx, scale, room, rType, variant, pack, drawWalls, selectedExit, selectedReverseExit, highContrast, autoMask ? sameTypeNeighbors : null);
            if (this.tileCache.size > 450) {
                this.tileCache.clear();
            }
            this.tileCache.set(cacheKey, tileCanvas);
        }

        ctx.drawImage(tileCanvas, rect.x, rect.y, tilePx, tilePx);
    }

    private buildExitsKey(room: Room, selEx: RoomExit | null, selRev: RoomExit | null): string {
        const dirs: ExitDir[] = [
            ExitDir.North,
            ExitDir.East,
            ExitDir.South,
            ExitDir.West,
            ExitDir.NorthEast,
            ExitDir.NorthWest,
            ExitDir.SouthEast,
            ExitDir.SouthWest,
            ExitDir.Up,
            ExitDir.Down,
            ExitDir.Other,
            ExitDir.Special,
        ];
        let out = "";
        for (const d of dirs) {
            const ex = room.exits[d];
            if (!ex || ex.to_room === room.id) {
                out += "0";
            } else {
                const isSel = ex === selEx || ex === selRev ? "s" : "";
                out += `${ex.type + 1}${isSel}`;
            }
        }
        return out;
    }

    private isAutoTileableOutdoor(rType: RoomType): boolean {
        return (
            rType === RoomType.Forest ||
            rType === RoomType.Field ||
            rType === RoomType.Water ||
            rType === RoomType.Underwater ||
            rType === RoomType.Desert ||
            rType === RoomType.Hills ||
            rType === RoomType.Mountain ||
            rType === RoomType.Path ||
            rType === RoomType.Air
        );
    }

    private renderTileToCanvas(
        size: number,
        scale: number,
        room: Room,
        rType: RoomType,
        variant: number,
        pack: ResolvedPack,
        drawWalls: boolean,
        selectedExit: RoomExit | null,
        selectedReverseExit: RoomExit | null,
        highContrast: boolean,
        autoJoin: { n?: boolean; s?: boolean; e?: boolean; w?: boolean } | null = null
    ): HTMLCanvasElement {
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const g = c.getContext("2d") as CanvasRenderingContext2D;
        const s = size / 32; // normalized 0..32 logical coordinate unit

        // Tabletop RPG terrain tile margin: leaves a crisp recessed dark gap between
        // non-connected adjacent rooms so every open connection vs wall is unmistakable!
        const m = 2.6 * s;
        const inner = size - m * 2;
        const rad = 2.2 * s;

        // 0. Draw unmistakable cardinal & diagonal exit bridges (or soft seamless outdoor joins when autoJoin is active)
        this.drawCardinalExitBridges(g, size, s, m, room, rType, pack, selectedExit, selectedReverseExit, autoJoin);
        this.drawDiagonalExits(g, s, room, pack, selectedExit, selectedReverseExit);

        // 1. Subtle drop shadow under the tabletop terrain tile
        g.save();
        g.fillStyle = "rgba(0, 0, 0, 0.55)";
        this.roundRectPath(g, m + 0.9 * s, m + 1.1 * s, inner, inner, rad);
        g.fill();
        g.restore();

        // 2. Clip to beveled terrain tile body & draw PNG or procedural terrain inside
        g.save();
        this.roundRectPath(g, m, m, inner, inner, rad);
        g.clip();

        const roomOverride = this.getRoomTileOverride(room);
        let effPack = pack;
        let effType = rType;
        let effVariant = variant;
        let drewCustomPng = false;
        let forceProcedural = false;

        if (roomOverride) {
            if (roomOverride.startsWith("pack:")) {
                // Cross-pack room override: "pack:<packId>:<roomTypeKey>:<variant>"
                const parts = roomOverride.slice(5).split(":");
                const targetPackId = parts[0];
                if (targetPackId && MapperTilesetRenderer.manifest.packs[targetPackId]) {
                    effPack = MapperTilesetRenderer.getResolvedPack(targetPackId);
                }
                if (parts[1]) {
                    const matchedEntry = Object.entries(ROOM_TYPE_KEYS).find(([, k]) => k === parts[1].toLowerCase());
                    if (matchedEntry) effType = Number(matchedEntry[0]) as RoomType;
                }
                if (parts[2] !== undefined) {
                    const vNum = parseInt(parts[2], 10);
                    if (!isNaN(vNum) && vNum >= 0) effVariant = vNum;
                }
            } else if (roomOverride.startsWith("variant:")) {
                const vNum = parseInt(roomOverride.slice(8), 10);
                if (!isNaN(vNum) && vNum >= 0) effVariant = vNum;
            } else if (roomOverride.startsWith("procedural:")) {
                forceProcedural = true;
                const parts = roomOverride.slice(11).split(":");
                if (parts.length === 2) {
                    const matchedEntry = Object.entries(ROOM_TYPE_KEYS).find(([, k]) => k === parts[0].toLowerCase());
                    if (matchedEntry) effType = Number(matchedEntry[0]) as RoomType;
                    const vNum = parseInt(parts[1], 10);
                    if (!isNaN(vNum) && vNum >= 0) effVariant = vNum;
                } else {
                    const vNum = parseInt(parts[0], 10);
                    if (!isNaN(vNum) && vNum >= 0) effVariant = vNum;
                }
            } else {
                const img = this.getImage(roomOverride);
                if (img) {
                    g.drawImage(img, m, m, inner, inner);
                    drewCustomPng = true;
                }
            }
        }

        if (!drewCustomPng && !forceProcedural) {
            const typeName = ROOM_TYPE_KEYS[effType] || "inside";
            const pngList = effPack.tiles[typeName] || effPack.tiles[String(effType)];
            if (pngList && pngList.length > 0) {
                const url = pngList[effVariant % pngList.length];
                const img = this.getImage(url);
                if (img) {
                    g.drawImage(img, m, m, inner, inner);
                    drewCustomPng = true;
                }
            }
        }

        if (!drewCustomPng) {
            this.drawProceduralTerrain(g, size, s, room, effType, effVariant, effPack);
        }

        // 3. Explicit custom room.color glaze (preserves manual colors like timed DT red, special yellow, or dark/light tiles)
        if (room.color && room.color !== "rgb(255,255,255)" && room.color !== "#ffffff") {
            const mRgb = room.color.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
            const isNeutralDarkGray = mRgb && Number(mRgb[1]) === Number(mRgb[2]) && Number(mRgb[2]) === Number(mRgb[3]) && Number(mRgb[1]) <= 150;
            g.save();
            if (isNeutralDarkGray) {
                // Deep obsidian/slate glaze that preserves underlying texture & veining while giving crisp dark-square contrast
                g.globalCompositeOperation = "multiply";
                g.globalAlpha = 0.86;
                g.fillStyle = "#2b303a";
                g.fillRect(m, m, inner, inner);
                g.globalCompositeOperation = "source-over";
                g.globalAlpha = 0.24;
                g.fillStyle = "#161920";
                g.fillRect(m, m, inner, inner);
            } else {
                g.globalAlpha = 0.36;
                g.fillStyle = room.color;
                g.fillRect(m, m, inner, inner);
            }
            g.restore();
        }

        // 4. 2.5D top-down walls on closed edges (indoor) or beveled rim (outdoor)
        if (drawWalls && this.isWalledRoom(room)) {
            this.drawBattlemapWalls(g, size, s, m, room, rType, pack);
        } else {
            this.drawOutdoorEdgeShading(g, size, s, m, room, pack);
        }
        g.restore();

        // 5. Crisp outer tile bezel (broken cleanly where cardinal exits open into bridges)
        this.drawTileBezel(g, size, s, m, room, pack);

        // 6. Highlight selected exit (for map editing clarity)
        this.drawSelectedExitIndicators(g, s, room, selectedExit, selectedReverseExit);

        // 7. Doors & Locked gates on cardinal/diagonal exits
        this.drawBattlemapDoors(g, s, room, pack, highContrast);

        // 8. Stairs Up/Down, Special, Teleport runes
        this.drawVerticalAndSpecialMarkers(g, s, room, pack, highContrast);

        return c;
    }

    private roundRectPath(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
        g.beginPath();
        g.moveTo(x + r, y);
        g.lineTo(x + w - r, y);
        g.quadraticCurveTo(x + w, y, x + w, y + r);
        g.lineTo(x + w, y + h - r);
        g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        g.lineTo(x + r, y + h);
        g.quadraticCurveTo(x, y + h, x, y + h - r);
        g.lineTo(x, y + r);
        g.quadraticCurveTo(x, y, x + r, y);
        g.closePath();
    }

    private drawCardinalExitBridges(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        m: number,
        room: Room,
        rType: RoomType,
        pack: ResolvedPack,
        selEx: RoomExit | null,
        selRev: RoomExit | null,
        autoJoin: { n?: boolean; s?: boolean; e?: boolean; w?: boolean } | null = null
    ) {
        const bw = 6.8 * s;
        const half = bw / 2;
        const cx = size / 2;
        const cy = size / 2;
        const inner = size - m * 2;

        const getOutdoorFill = (): { base: string; accent: string } => {
            switch (rType) {
                case RoomType.Forest: return { base: pack.grass, accent: pack.forestCanopy };
                case RoomType.Field:
                case RoomType.Hills: return { base: pack.grass, accent: pack.grassAccent };
                case RoomType.Water: return { base: pack.water, accent: pack.waterAccent };
                case RoomType.Underwater: return { base: pack.lavaWater ? pack.water : "#0f2e45", accent: pack.waterAccent };
                case RoomType.Desert: return { base: pack.sand, accent: "rgba(255,240,195,0.28)" };
                case RoomType.Mountain: return { base: pack.stoneDark, accent: pack.wallTop };
                case RoomType.Path: return { base: pack.grass, accent: pack.path };
                case RoomType.Air: return { base: "#325075", accent: "rgba(235,246,255,0.35)" };
                default: return { base: pack.stone, accent: pack.bridgeColor };
            }
        };

        const drawSoftJoin = (dir: "n" | "s" | "e" | "w") => {
            const { base, accent } = getOutdoorFill();
            const span = inner - 2 * s;
            const depth = m + 2.4 * s;
            g.save();
            g.fillStyle = base;
            if (dir === "n") g.fillRect(m + s, 0, span, depth);
            else if (dir === "s") g.fillRect(m + s, size - depth, span, depth);
            else if (dir === "w") g.fillRect(0, m + s, depth, span);
            else g.fillRect(size - depth, m + s, depth, span);

            // Subtle matching organic detail bridging the seam
            g.fillStyle = accent;
            g.globalAlpha = rType === RoomType.Forest ? 0.85 : 0.45;
            if (rType === RoomType.Forest) {
                const pts = dir === "n" ? [[m + 4 * s, m * 0.6], [size - m - 4 * s, m * 0.6]]
                    : dir === "s" ? [[m + 4 * s, size - m * 0.6], [size - m - 4 * s, size - m * 0.6]]
                    : dir === "w" ? [[m * 0.6, m + 4 * s], [m * 0.6, size - m - 4 * s]]
                    : [[size - m * 0.6, m + 4 * s], [size - m * 0.6, size - m - 4 * s]];
                for (const [px, py] of pts) {
                    g.beginPath(); g.arc(px, py, 2.8 * s, 0, Math.PI * 2); g.fill();
                }
            } else if (rType === RoomType.Path) {
                if (dir === "n") g.fillRect(cx - 3.6 * s, 0, 7.2 * s, depth);
                else if (dir === "s") g.fillRect(cx - 3.6 * s, size - depth, 7.2 * s, depth);
                else if (dir === "w") g.fillRect(0, cy - 3.6 * s, depth, 7.2 * s);
                else g.fillRect(size - depth, cy - 3.6 * s, depth, 7.2 * s);
            } else {
                g.strokeStyle = accent;
                g.lineWidth = Math.max(1, 0.9 * s);
                g.beginPath();
                if (dir === "n" || dir === "s") {
                    const y = dir === "n" ? m * 0.55 : size - m * 0.55;
                    g.moveTo(m + 4 * s, y); g.lineTo(size - m - 4 * s, y);
                } else {
                    const x = dir === "w" ? m * 0.55 : size - m * 0.55;
                    g.moveTo(x, m + 4 * s); g.lineTo(x, size - m - 4 * s);
                }
                g.stroke();
            }
            g.restore();
        };

        const drawBridge = (dir: "n" | "s" | "e" | "w", x: number, y: number, w: number, h: number, horiz: boolean, ex: RoomExit | undefined) => {
            if (!this.hasExit(ex, room)) return;
            const isSel = ex === selEx || ex === selRev;
            if (!isSel && autoJoin && autoJoin[dir]) {
                drawSoftJoin(dir);
                return;
            }
            g.save();
            // Dark casing for sharp silhouette over dark background
            g.fillStyle = "#080605";
            g.fillRect(x - (horiz ? 0 : 1.1 * s), y - (horiz ? 1.1 * s : 0), w + (horiz ? 0 : 2.2 * s), h + (horiz ? 2.2 * s : 0));
            // Bright clear pathway bridge
            g.fillStyle = isSel ? "#4a82ff" : pack.bridgeColor;
            g.fillRect(x, y, w, h);
            // Subtle warm center tread
            g.fillStyle = isSel ? "#8fb5ff" : "rgba(255, 244, 214, 0.35)";
            if (horiz) {
                g.fillRect(x, y + h * 0.28, w, h * 0.44);
            } else {
                g.fillRect(x + w * 0.28, y, w * 0.44, h);
            }
            g.restore();
        };

        drawBridge("n", cx - half, 0, bw, m + 1.4 * s, false, room.exits.n);
        drawBridge("s", cx - half, size - m - 1.4 * s, bw, m + 1.4 * s, false, room.exits.s);
        drawBridge("w", 0, cy - half, m + 1.4 * s, bw, true, room.exits.w);
        drawBridge("e", size - m - 1.4 * s, cy - half, m + 1.4 * s, bw, true, room.exits.e);
    }

    private drawTileBezel(g: CanvasRenderingContext2D, size: number, s: number, m: number, room: Room, pack: ResolvedPack) {
        g.save();
        g.strokeStyle = "rgba(8, 6, 4, 0.85)";
        g.lineWidth = Math.max(1.1, 1.0 * s);
        const x1 = m;
        const y1 = m;
        const x2 = size - m;
        const y2 = size - m;
        const gapHalf = 3.6 * s;
        const cx = size / 2;
        const cy = size / 2;

        const seg = (ax: number, ay: number, bx: number, by: number, open: boolean, horiz: boolean) => {
            g.beginPath();
            if (!open) {
                g.moveTo(ax, ay);
                g.lineTo(bx, by);
            } else if (horiz) {
                g.moveTo(ax, ay);
                g.lineTo(cx - gapHalf, ay);
                g.moveTo(cx + gapHalf, ay);
                g.lineTo(bx, by);
            } else {
                g.moveTo(ax, ay);
                g.lineTo(ax, cy - gapHalf);
                g.moveTo(ax, cy + gapHalf);
                g.lineTo(bx, by);
            }
            g.stroke();
        };

        const openN = this.hasExit(room.exits.n, room);
        const openS = this.hasExit(room.exits.s, room);
        const openW = this.hasExit(room.exits.w, room);
        const openE = this.hasExit(room.exits.e, room);

        seg(x1, y1, x2, y1, openN, true);
        seg(x1, y2, x2, y2, openS, true);
        seg(x1, y1, x1, y2, openW, false);
        seg(x2, y1, x2, y2, openE, false);

        // Subtle warm gilded inner highlight on closed top/left edges for tabletop relief
        g.strokeStyle = pack.wallHighlight;
        g.globalAlpha = 0.28;
        g.lineWidth = Math.max(0.75, 0.65 * s);
        seg(x1 + 0.8 * s, y1 + 0.8 * s, x2 - 0.8 * s, y1 + 0.8 * s, openN, true);
        seg(x1 + 0.8 * s, y1 + 0.8 * s, x1 + 0.8 * s, y2 - 0.8 * s, openW, false);

        // Custom room color crisp rim if set
        if (room.color && room.color !== "rgb(255,255,255)" && room.color !== "#ffffff") {
            g.globalAlpha = 0.92;
            g.strokeStyle = room.color;
            g.lineWidth = Math.max(1.4, 1.45 * s);
            this.roundRectPath(g, m + 0.7 * s, m + 0.7 * s, size - m * 2 - 1.4 * s, size - m * 2 - 1.4 * s, 1.8 * s);
            g.stroke();
        }
        g.restore();
    }

    private drawProceduralTerrain(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        room: Room,
        rType: RoomType,
        variant: number,
        pack: ResolvedPack
    ) {
        const rand = seededRand((rType + 1) * 7919 + variant * 104729 + 31);

        switch (rType) {
            case RoomType.Inside:
                this.drawFlagstoneFloor(g, size, s, rand, pack, variant, false);
                break;
            case RoomType.Underground:
                this.drawCavernFloor(g, size, s, rand, pack, variant);
                break;
            case RoomType.Forest:
                this.drawForestTile(g, size, s, room, rand, pack, variant);
                break;
            case RoomType.Field:
                this.drawFieldTile(g, size, s, room, rand, pack, variant);
                break;
            case RoomType.Water:
                this.drawWaterTile(g, size, s, room, rand, pack, false);
                break;
            case RoomType.Underwater:
                this.drawWaterTile(g, size, s, room, rand, pack, true);
                break;
            case RoomType.Mountain:
                this.drawMountainTile(g, size, s, room, rand, pack, variant);
                break;
            case RoomType.Hills:
                this.drawHillsTile(g, size, s, room, rand, pack, variant);
                break;
            case RoomType.Street:
                this.drawStreetTile(g, size, s, room, rand, pack);
                break;
            case RoomType.Crossroad:
                this.drawPlazaTile(g, size, s, room, rand, pack);
                break;
            case RoomType.Path:
                this.drawPathTile(g, size, s, room, rand, pack);
                break;
            case RoomType.City:
                this.drawCityTile(g, size, s, room, rand, pack, variant);
                break;
            case RoomType.Mercant:
                this.drawShopTile(g, size, s, rand, pack);
                break;
            case RoomType.Desert:
                this.drawDesertTile(g, size, s, rand, pack, variant);
                break;
            case RoomType.Air:
                this.drawAirTile(g, size, s, rand, pack);
                break;
            case RoomType.DeathTrap:
                this.drawDeathTrapTile(g, size, s, rand, pack);
                break;
            default:
                this.drawFlagstoneFloor(g, size, s, rand, pack, variant, false);
                break;
        }
    }

    private drawFlagstoneFloor(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        rand: () => number,
        pack: ResolvedPack,
        variant: number,
        dark: boolean
    ) {
        if (pack.wooden && !dark) {
            // Rustic peasant/village timber floorboards for indoor tiles
            g.fillStyle = pack.wood;
            g.fillRect(0, 0, size, size);
            const plankH = 4 * s;
            for (let y = 0; y < size; y += plankH) {
                const shade = (rand() - 0.5) * 0.16;
                g.fillStyle = shade >= 0 ? `rgba(255,235,195,${shade.toFixed(3)})` : `rgba(0,0,0,${(-shade).toFixed(3)})`;
                g.fillRect(0, y, size, plankH);
                g.strokeStyle = "rgba(24, 14, 7, 0.55)";
                g.lineWidth = Math.max(0.7, 0.55 * s);
                g.beginPath();
                g.moveTo(0, y);
                g.lineTo(size, y);
                g.stroke();
            }
            const glow = g.createRadialGradient(size * 0.5, size * 0.5, size * 0.05, size * 0.5, size * 0.5, size * 0.55);
            glow.addColorStop(0, pack.torchGlow);
            glow.addColorStop(1, "rgba(0,0,0,0.20)");
            g.fillStyle = glow;
            g.fillRect(0, 0, size, size);
            return;
        }

        g.fillStyle = dark ? pack.stoneDark : pack.stone;
        g.fillRect(0, 0, size, size);

        // Hand-laid asymmetrical stone flagstones
        const rows = 4;
        const rowH = size / rows;
        for (let r = 0; r < rows; r++) {
            const y = r * rowH;
            let x = -(rand() * rowH * 0.45);
            while (x < size) {
                const w = rowH * (0.85 + rand() * 0.85);
                const shade = (rand() - 0.5) * 0.16;
                g.fillStyle = shade >= 0 ? `rgba(255,245,225,${shade.toFixed(3)})` : `rgba(0,0,0,${(-shade).toFixed(3)})`;
                g.fillRect(x + 0.6 * s, y + 0.6 * s, w - 1.2 * s, rowH - 1.2 * s);

                // Top-left stone bevel highlight
                g.strokeStyle = "rgba(255, 245, 225, 0.10)";
                g.lineWidth = Math.max(0.75, 0.55 * s);
                g.beginPath();
                g.moveTo(x + 0.8 * s, y + rowH - 0.8 * s);
                g.lineTo(x + 0.8 * s, y + 0.8 * s);
                g.lineTo(x + w - 0.8 * s, y + 0.8 * s);
                g.stroke();

                // Dark mortar joint
                g.strokeStyle = "rgba(12, 9, 7, 0.55)";
                g.lineWidth = Math.max(0.8, 0.65 * s);
                g.strokeRect(x, y, w, rowH);

                x += w;
            }
        }

        // Occasional crack / stone speckle
        if (variant % 2 === 1) {
            g.strokeStyle = "rgba(12, 8, 6, 0.48)";
            g.lineWidth = Math.max(0.7, 0.55 * s);
            const cx = (8 + rand() * 14) * s;
            const cy = (8 + rand() * 14) * s;
            g.beginPath();
            g.moveTo(cx, cy);
            g.lineTo(cx + (rand() - 0.5) * 8 * s, cy + (rand() - 0.5) * 8 * s);
            g.lineTo(cx + (rand() - 0.5) * 11 * s, cy + (rand() - 0.5) * 11 * s);
            g.stroke();
        }

        // Moss patches in ruins pack
        if (pack.mossy) {
            for (let i = 0; i < 4; i++) {
                g.fillStyle = "rgba(64, 102, 46, 0.35)";
                g.beginPath();
                g.arc(rand() * size, rand() * size, (1.5 + rand() * 2.5) * s, 0, Math.PI * 2);
                g.fill();
            }
        }

        // Subtle neutral stone inlay in castle/temple packs (never red — red is reserved exclusively for DTs)
        if (pack.carpet && variant === 2) {
            g.strokeStyle = "rgba(210, 185, 138, 0.22)";
            g.lineWidth = Math.max(0.8, 0.7 * s);
            g.strokeRect(8.5 * s, 8.5 * s, 15 * s, 15 * s);
        }

        // Ancient Greek marble gold meander border & column accents
        if (pack.marble) {
            g.strokeStyle = "rgba(207, 161, 79, 0.55)";
            g.lineWidth = Math.max(0.9, 0.85 * s);
            g.strokeRect(6.2 * s, 6.2 * s, 19.6 * s, 19.6 * s);
            if (variant % 2 === 0) {
                g.fillStyle = "#f2ece1";
                g.strokeStyle = "rgba(120, 102, 72, 0.65)";
                for (const [px, py] of [[7.5, 7.5], [24.5, 7.5], [7.5, 24.5], [24.5, 24.5]]) {
                    g.beginPath();
                    g.arc(px * s, py * s, 1.5 * s, 0, Math.PI * 2);
                    g.fill();
                    g.stroke();
                }
            }
        }

        // Astral cosmic star glints on crystalline floor
        if (pack.starfield) {
            for (let i = 0; i < 6; i++) {
                g.fillStyle = i % 2 === 0 ? "rgba(175, 232, 255, 0.72)" : "rgba(218, 170, 255, 0.65)";
                g.beginPath();
                g.arc((5 + rand() * 22) * s, (5 + rand() * 22) * s, (0.5 + rand() * 0.8) * s, 0, Math.PI * 2);
                g.fill();
            }
        }

        // Submerged Atlantis caustic waves & rising bubbles
        if (pack.submerged) {
            g.strokeStyle = "rgba(115, 235, 245, 0.28)";
            g.lineWidth = Math.max(0.8, 0.7 * s);
            g.beginPath();
            g.moveTo(4 * s, 12 * s);
            g.quadraticCurveTo(16 * s, 9 * s, 28 * s, 13 * s);
            g.moveTo(4 * s, 21 * s);
            g.quadraticCurveTo(16 * s, 24 * s, 28 * s, 20 * s);
            g.stroke();
            g.fillStyle = "rgba(200, 250, 255, 0.55)";
            for (let i = 0; i < 4; i++) {
                g.beginPath();
                g.arc((6 + rand() * 20) * s, (6 + rand() * 20) * s, (0.6 + rand() * 0.7) * s, 0, Math.PI * 2);
                g.fill();
            }
        }

        // Oriental subtle warm gold temple frame accent (never red — red is reserved for DTs)
        if (pack.oriental && variant % 2 === 0) {
            g.strokeStyle = "rgba(204, 168, 96, 0.32)";
            g.lineWidth = Math.max(0.9, 0.8 * s);
            g.strokeRect(6.5 * s, 6.5 * s, 19 * s, 19 * s);
        }

        // Cloudy sky-city sunlit alabaster edge mist
        if (pack.cloudy) {
            g.fillStyle = "rgba(255, 255, 255, 0.22)";
            g.beginPath();
            g.arc(9 * s, 9 * s, 4.2 * s, 0, Math.PI * 2);
            g.arc(23 * s, 23 * s, 3.8 * s, 0, Math.PI * 2);
            g.fill();
        }

        // Warm central torchlight bounce
        const glow = g.createRadialGradient(size * 0.5, size * 0.5, size * 0.05, size * 0.5, size * 0.5, size * 0.55);
        glow.addColorStop(0, pack.torchGlow);
        glow.addColorStop(1, "rgba(0,0,0,0.22)");
        g.fillStyle = glow;
        g.fillRect(0, 0, size, size);
    }

    private drawCavernFloor(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        rand: () => number,
        pack: ResolvedPack,
        variant: number
    ) {
        g.fillStyle = pack.stoneDark;
        g.fillRect(0, 0, size, size);

        // Organic uneven cavern rock patches
        for (let i = 0; i < 9; i++) {
            const x = rand() * size;
            const y = rand() * size;
            const r = (3 + rand() * 5.5) * s;
            g.fillStyle = i % 2 === 0 ? "rgba(255,240,220,0.06)" : "rgba(0,0,0,0.20)";
            g.beginPath();
            g.ellipse(x, y, r, r * (0.6 + rand() * 0.4), rand() * Math.PI, 0, Math.PI * 2);
            g.fill();
        }

        // Pebbles & rubble
        for (let i = 0; i < 7; i++) {
            g.fillStyle = "rgba(20,16,14,0.55)";
            g.beginPath();
            g.arc((4 + rand() * 24) * s, (4 + rand() * 24) * s, (0.7 + rand() * 1.1) * s, 0, Math.PI * 2);
            g.fill();
        }

        // Abyssal glowing lava fissures or ruins damp puddle
        if (pack.lavaWater && variant % 2 === 0) {
            g.strokeStyle = "rgba(255, 110, 28, 0.72)";
            g.lineWidth = Math.max(1, 0.9 * s);
            g.beginPath();
            g.moveTo((6 + rand() * 5) * s, (8 + rand() * 14) * s);
            g.lineTo(16 * s, (12 + rand() * 8) * s);
            g.lineTo((22 + rand() * 4) * s, (10 + rand() * 12) * s);
            g.stroke();
        } else if (pack.crystals && variant % 2 === 1) {
            // Glowing subterranean crystal cluster
            const cx = (8 + rand() * 14) * s;
            const cy = (8 + rand() * 14) * s;
            const cg = g.createRadialGradient(cx, cy, 0.5 * s, cx, cy, 5.5 * s);
            cg.addColorStop(0, "rgba(110, 225, 255, 0.55)");
            cg.addColorStop(1, "rgba(110, 225, 255, 0)");
            g.fillStyle = cg;
            g.beginPath();
            g.arc(cx, cy, 5.5 * s, 0, Math.PI * 2);
            g.fill();

            g.fillStyle = "#8ce8ff";
            g.beginPath();
            g.moveTo(cx, cy - 2.6 * s);
            g.lineTo(cx + 1.5 * s, cy + 0.5 * s);
            g.lineTo(cx, cy + 1.8 * s);
            g.lineTo(cx - 1.5 * s, cy + 0.5 * s);
            g.closePath();
            g.fill();
        } else if (pack.mossy && variant === 1) {
            g.fillStyle = "rgba(42, 84, 66, 0.45)";
            g.beginPath();
            g.ellipse(16 * s, 17 * s, 5.5 * s, 3.8 * s, 0.3, 0, Math.PI * 2);
            g.fill();
        }
    }

    private drawExitWalkways(g: CanvasRenderingContext2D, s: number, room: Room, color: string, widthUnits: number) {
        g.save();
        g.strokeStyle = color;
        g.lineWidth = Math.max(2, widthUnits * s);
        g.lineCap = "round";
        const cx = 16 * s;
        const cy = 16 * s;
        const targets: [ExitDir, number, number][] = [
            [ExitDir.North, 16 * s, 0],
            [ExitDir.South, 16 * s, 32 * s],
            [ExitDir.West, 0, 16 * s],
            [ExitDir.East, 32 * s, 16 * s],
            [ExitDir.NorthWest, 0, 0],
            [ExitDir.NorthEast, 32 * s, 0],
            [ExitDir.SouthWest, 0, 32 * s],
            [ExitDir.SouthEast, 32 * s, 32 * s],
        ];
        let any = false;
        for (const [dir, tx, ty] of targets) {
            if (this.hasExit(room.exits[dir], room)) {
                any = true;
                g.beginPath();
                g.moveTo(cx, cy);
                g.lineTo(tx, ty);
                g.stroke();
            }
        }
        if (any) {
            g.fillStyle = color;
            g.beginPath();
            g.arc(cx, cy, (widthUnits * 0.55) * s, 0, Math.PI * 2);
            g.fill();
        }
        g.restore();
    }

    private drawForestTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        room: Room,
        rand: () => number,
        pack: ResolvedPack,
        variant: number
    ) {
        g.fillStyle = pack.grass;
        g.fillRect(0, 0, size, size);

        // Mottled woodland undergrowth
        for (let i = 0; i < 6; i++) {
            g.fillStyle = "rgba(0, 0, 0, 0.14)";
            g.beginPath();
            g.arc(rand() * size, rand() * size, (4 + rand() * 5) * s, 0, Math.PI * 2);
            g.fill();
        }

        // Subtle forest trail connecting exits
        this.drawExitWalkways(g, s, room, pack.path, 5.2);

        // 2.5D layered tree canopies positioned away from open paths (corners & closed sides)
        const spots: [number, number, number][] = [
            [5.5, 5.5, 5.2],
            [26.5, 5.5, 5.0],
            [5.5, 26.5, 5.1],
            [26.5, 26.5, 5.3],
        ];
        if (!this.hasExit(room.exits.n, room)) spots.push([16, 4.5, 4.4]);
        if (!this.hasExit(room.exits.s, room)) spots.push([16, 27.5, 4.4]);
        if (!this.hasExit(room.exits.w, room)) spots.push([4.5, 16, 4.4]);
        if (!this.hasExit(room.exits.e, room)) spots.push([27.5, 16, 4.4]);

        for (let i = 0; i < spots.length; i++) {
            const [bx, by, br] = spots[i];
            const jx = (bx + (rand() - 0.5) * 2.4) * s;
            const jy = (by + (rand() - 0.5) * 2.4) * s;
            const r = (br + (variant === i % 5 ? 0.8 : -0.3) + (rand() - 0.5) * 0.8) * s;

            // Cast drop shadow
            g.fillStyle = "rgba(0, 0, 0, 0.42)";
            g.beginPath();
            g.arc(jx + 1.4 * s, jy + 1.6 * s, r, 0, Math.PI * 2);
            g.fill();

            // Dark outer canopy
            g.fillStyle = pack.forestCanopy;
            g.beginPath();
            g.arc(jx, jy, r, 0, Math.PI * 2);
            g.fill();

            // Mid foliage lobe
            g.fillStyle = pack.forestHighlight;
            g.beginPath();
            g.arc(jx - r * 0.2, jy - r * 0.2, r * 0.68, 0, Math.PI * 2);
            g.fill();

            // Crown top sunlit highlight (or snow cap / sakura cherry blossoms)
            g.fillStyle = pack.snowy
                ? "rgba(235, 248, 255, 0.72)"
                : (pack.oriental && i % 2 === 0 ? "rgba(242, 168, 196, 0.62)" : "rgba(220, 245, 175, 0.16)");
            g.beginPath();
            g.arc(jx - r * 0.3, jy - r * 0.3, r * 0.34, 0, Math.PI * 2);
            g.fill();
        }
    }

    private drawFieldTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        room: Room,
        rand: () => number,
        pack: ResolvedPack,
        variant: number
    ) {
        g.fillStyle = pack.grass;
        g.fillRect(0, 0, size, size);

        // Meadow tonal variation patches
        for (let i = 0; i < 6; i++) {
            g.fillStyle = pack.grassAccent;
            g.globalAlpha = 0.28;
            g.beginPath();
            g.ellipse(rand() * size, rand() * size, (4 + rand() * 5) * s, (3 + rand() * 4) * s, rand() * 3, 0, Math.PI * 2);
            g.fill();
        }
        g.globalAlpha = 1;

        // Subtle dirt path along exits
        this.drawExitWalkways(g, s, room, "rgba(130, 108, 72, 0.38)", 4.6);

        // Grass tufts & tiny wildflowers/stones
        for (let i = 0; i < 8; i++) {
            const x = (3 + rand() * 26) * s;
            const y = (3 + rand() * 26) * s;
            g.strokeStyle = "rgba(18, 30, 14, 0.45)";
            g.lineWidth = Math.max(0.7, 0.55 * s);
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x - 0.8 * s, y - 1.7 * s);
            g.moveTo(x, y);
            g.lineTo(x + 0.9 * s, y - 1.5 * s);
            g.stroke();
        }
        if (variant % 2 === 0 && !pack.lavaWater) {
            g.fillStyle = pack.snowy ? "rgba(255,255,255,0.65)" : "rgba(245, 224, 130, 0.55)";
            for (let i = 0; i < 4; i++) {
                g.beginPath();
                g.arc((5 + rand() * 22) * s, (5 + rand() * 22) * s, 0.65 * s, 0, Math.PI * 2);
                g.fill();
            }
        }
    }

    private drawWaterTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        room: Room,
        rand: () => number,
        pack: ResolvedPack,
        underwater: boolean
    ) {
        const grad = g.createLinearGradient(0, 0, size, size);
        if (underwater && !pack.lavaWater) {
            grad.addColorStop(0, "#0c2538");
            grad.addColorStop(1, "#143e59");
        } else {
            grad.addColorStop(0, pack.water);
            grad.addColorStop(1, pack.lavaWater ? "#7a1608" : "#12344a");
        }
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);

        if (pack.lavaWater) {
            // Molten magma veins + dark cooling obsidian crust
            for (let i = 0; i < 4; i++) {
                g.fillStyle = "rgba(28, 14, 12, 0.65)";
                g.beginPath();
                g.ellipse((6 + rand() * 20) * s, (6 + rand() * 20) * s, (3 + rand() * 3.5) * s, (2 + rand() * 2.5) * s, rand() * 3, 0, Math.PI * 2);
                g.fill();
            }
            g.strokeStyle = pack.waterAccent;
            g.lineWidth = Math.max(1, 0.9 * s);
            for (let i = 0; i < 3; i++) {
                const y = (6 + i * 9 + rand() * 3) * s;
                g.beginPath();
                g.moveTo(2 * s, y);
                g.quadraticCurveTo(16 * s, y + (rand() - 0.5) * 6 * s, 30 * s, y);
                g.stroke();
            }
        } else {
            // Shimmering wave ripples / underwater caustics
            g.strokeStyle = underwater ? "rgba(120, 215, 240, 0.30)" : pack.waterAccent;
            g.globalAlpha = 0.55;
            g.lineWidth = Math.max(0.8, 0.75 * s);
            for (let i = 0; i < 4; i++) {
                const wy = (5 + i * 7 + rand() * 2) * s;
                const wx = (3 + rand() * 8) * s;
                g.beginPath();
                g.moveTo(wx, wy);
                g.quadraticCurveTo(wx + 5 * s, wy - 1.6 * s, wx + 10 * s, wy);
                g.quadraticCurveTo(wx + 15 * s, wy + 1.6 * s, wx + 20 * s, wy);
                g.stroke();
            }
            g.globalAlpha = 1;

            if (underwater) {
                g.fillStyle = "rgba(185, 240, 255, 0.45)";
                for (let i = 0; i < 5; i++) {
                    g.beginPath();
                    g.arc((5 + rand() * 22) * s, (5 + rand() * 22) * s, (0.7 + rand() * 0.9) * s, 0, Math.PI * 2);
                    g.fill();
                }
            }
        }

        // Subtle stone/wooden stepping stones if room has exits
        if (!underwater && (this.hasExit(room.exits.n, room) || this.hasExit(room.exits.s, room) || this.hasExit(room.exits.e, room) || this.hasExit(room.exits.w, room))) {
            g.fillStyle = "rgba(255, 255, 255, 0.08)";
            g.beginPath();
            g.arc(16 * s, 16 * s, 3 * s, 0, Math.PI * 2);
            g.fill();
        }
    }

    private drawMountainTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        room: Room,
        rand: () => number,
        pack: ResolvedPack,
        variant: number
    ) {
        g.fillStyle = pack.stoneDark;
        g.fillRect(0, 0, size, size);

        // Craggy top-down mountain ridges
        const peaks: [number, number, number][] = [
            [7, 7, 7],
            [25, 8, 6.5],
            [8, 25, 6.5],
            [24, 24, 7.2],
        ];
        if (variant % 2 === 0) peaks.push([16, 16, 6.0]);

        for (const [px, py, pr] of peaks) {
            const cx = (px + (rand() - 0.5) * 2) * s;
            const cy = (py + (rand() - 0.5) * 2) * s;
            const r = pr * s;

            // Shadow side (SE)
            g.fillStyle = "rgba(0, 0, 0, 0.46)";
            g.beginPath();
            g.moveTo(cx, cy - r * 0.9);
            g.lineTo(cx + r * 0.95, cy + r * 0.4);
            g.lineTo(cx + r * 0.2, cy + r * 0.95);
            g.lineTo(cx - r * 0.7, cy + r * 0.5);
            g.closePath();
            g.fill();

            // Lit rock face (NW)
            g.fillStyle = pack.wallTop;
            g.beginPath();
            g.moveTo(cx, cy - r * 0.85);
            g.lineTo(cx + r * 0.7, cy + r * 0.25);
            g.lineTo(cx, cy + r * 0.65);
            g.lineTo(cx - r * 0.8, cy + r * 0.2);
            g.closePath();
            g.fill();

            // Ridge highlight / snow cap
            g.fillStyle = pack.snowy ? "rgba(235, 247, 255, 0.85)" : pack.wallHighlight;
            g.beginPath();
            g.moveTo(cx, cy - r * 0.85);
            g.lineTo(cx + r * 0.25, cy - r * 0.1);
            g.lineTo(cx - r * 0.45, cy - r * 0.05);
            g.closePath();
            g.fill();
        }

        // Narrow mountain pass connecting exits
        this.drawExitWalkways(g, s, room, pack.path, 4.2);
    }

    private drawHillsTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        room: Room,
        rand: () => number,
        pack: ResolvedPack,
        variant: number
    ) {
        g.fillStyle = pack.grass;
        g.fillRect(0, 0, size, size);

        // Topographic curved hill mounds
        for (let i = 0; i < 3; i++) {
            const cx = (7 + i * 9 + (variant - 2)) * s;
            const cy = (8 + (i % 2) * 14 + (rand() - 0.5) * 4) * s;
            const rx = (6.5 + rand() * 2.5) * s;
            const ry = (4.5 + rand() * 2) * s;

            g.fillStyle = "rgba(0, 0, 0, 0.22)";
            g.beginPath();
            g.ellipse(cx + 1.2 * s, cy + 1.4 * s, rx, ry, 0, 0, Math.PI * 2);
            g.fill();

            g.fillStyle = pack.grassAccent;
            g.beginPath();
            g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            g.fill();

            g.strokeStyle = "rgba(255, 245, 215, 0.14)";
            g.lineWidth = Math.max(0.8, 0.65 * s);
            g.beginPath();
            g.ellipse(cx - 0.8 * s, cy - 0.8 * s, rx * 0.62, ry * 0.55, 0, Math.PI * 1.1, Math.PI * 1.9);
            g.stroke();
        }

        this.drawExitWalkways(g, s, room, pack.path, 4.4);
    }

    private drawStreetTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        room: Room,
        rand: () => number,
        pack: ResolvedPack
    ) {
        g.fillStyle = pack.stoneDark;
        g.fillRect(0, 0, size, size);

        // Cobblestone road surface
        const step = 4.5 * s;
        for (let y = 0; y < size; y += step) {
            const off = (Math.floor(y / step) % 2) * (step * 0.5);
            for (let x = -step; x < size + step; x += step) {
                const shade = (rand() - 0.5) * 0.15;
                g.fillStyle = pack.stone;
                g.fillRect(x + off + 0.4 * s, y + 0.4 * s, step - 0.8 * s, step - 0.8 * s);
                g.fillStyle = shade >= 0 ? `rgba(255,245,220,${shade.toFixed(3)})` : `rgba(0,0,0,${(-shade).toFixed(3)})`;
                g.fillRect(x + off + 0.4 * s, y + 0.4 * s, step - 0.8 * s, step - 0.8 * s);
            }
        }

        // Raised stone curbs on closed sides
        g.fillStyle = pack.wallTop;
        const curb = 2.6 * s;
        if (!this.hasExit(room.exits.n, room)) g.fillRect(0, 0, size, curb);
        if (!this.hasExit(room.exits.s, room)) g.fillRect(0, size - curb, size, curb);
        if (!this.hasExit(room.exits.w, room)) g.fillRect(0, 0, curb, size);
        if (!this.hasExit(room.exits.e, room)) g.fillRect(size - curb, 0, curb, size);

        // Underdark / evil city eerie violet-crimson corner brazier glow
        if (pack.underdark) {
            const glow = g.createRadialGradient(size * 0.5, size * 0.5, 1 * s, size * 0.5, size * 0.5, 13 * s);
            glow.addColorStop(0, "rgba(182, 88, 255, 0.22)");
            glow.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = glow;
            g.fillRect(0, 0, size, size);
        }
    }

    private drawPlazaTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        room: Room,
        rand: () => number,
        pack: ResolvedPack
    ) {
        this.drawStreetTile(g, size, s, room, rand, pack);

        // Distinct octagonal / diamond stone courtyard paving (no circle, no blue)
        const cx = 16 * s;
        const cy = 16 * s;
        const r = 8.2 * s;
        const rIn = 4.6 * s;

        g.save();
        g.fillStyle = pack.wallHighlight;
        g.globalAlpha = 0.55;
        g.beginPath();
        g.moveTo(cx, cy - r);
        g.lineTo(cx + r, cy);
        g.lineTo(cx, cy + r);
        g.lineTo(cx - r, cy);
        g.closePath();
        g.fill();

        g.globalAlpha = 0.75;
        g.strokeStyle = "rgba(18, 13, 9, 0.65)";
        g.lineWidth = Math.max(0.9, 0.8 * s);
        g.stroke();

        g.fillStyle = pack.stone;
        g.globalAlpha = 0.9;
        g.beginPath();
        g.moveTo(cx, cy - rIn);
        g.lineTo(cx + rIn, cy);
        g.lineTo(cx, cy + rIn);
        g.lineTo(cx - rIn, cy);
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();
    }

    private drawPathTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        room: Room,
        rand: () => number,
        pack: ResolvedPack
    ) {
        g.fillStyle = pack.grass;
        g.fillRect(0, 0, size, size);

        // Soft dirt/gravel track connecting exits
        this.drawExitWalkways(g, s, room, pack.corridorEdge, 11.2);
        this.drawExitWalkways(g, s, room, pack.path, 9.2);

        // Pebbles along path
        for (let i = 0; i < 8; i++) {
            g.fillStyle = i % 2 === 0 ? "rgba(255,240,210,0.22)" : "rgba(20,14,10,0.35)";
            g.beginPath();
            g.arc((8 + rand() * 16) * s, (8 + rand() * 16) * s, (0.5 + rand() * 0.8) * s, 0, Math.PI * 2);
            g.fill();
        }
    }

    private drawCityTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        room: Room,
        rand: () => number,
        pack: ResolvedPack,
        variant: number
    ) {
        this.drawStreetTile(g, size, s, room, rand, pack);

        // Top-down medieval shingled roofs flanking closed corners/edges
        const drawRoof = (x: number, y: number, w: number, h: number) => {
            g.fillStyle = "rgba(0,0,0,0.45)";
            g.fillRect(x + 1.2 * s, y + 1.4 * s, w, h);
            g.fillStyle = pack.roof;
            g.fillRect(x, y, w, h);
            // Lighter slope + ridge line
            g.fillStyle = "rgba(255, 235, 200, 0.14)";
            g.fillRect(x, y, w, h * 0.48);
            g.strokeStyle = "rgba(18, 12, 10, 0.65)";
            g.lineWidth = Math.max(0.8, 0.7 * s);
            g.strokeRect(x, y, w, h);
            g.beginPath();
            g.moveTo(x, y + h * 0.5);
            g.lineTo(x + w, y + h * 0.5);
            g.stroke();
        };

        const rw = 8.5 * s;
        const rh = 7.5 * s;
        if (!this.hasExit(room.exits.nw, room) && !this.hasExit(room.exits.n, room) && !this.hasExit(room.exits.w, room)) {
            drawRoof(1 * s, 1 * s, rw, rh);
        } else if (variant % 2 === 0) {
            drawRoof(1 * s, 1 * s, 6.2 * s, 6.2 * s);
        }
        if (!this.hasExit(room.exits.ne, room) && !this.hasExit(room.exits.n, room) && !this.hasExit(room.exits.e, room)) {
            drawRoof(size - rw - 1 * s, 1 * s, rw, rh);
        } else if (variant % 2 === 1) {
            drawRoof(size - 7.2 * s, 1 * s, 6.2 * s, 6.2 * s);
        }
        if (!this.hasExit(room.exits.sw, room) && !this.hasExit(room.exits.s, room) && !this.hasExit(room.exits.w, room)) {
            drawRoof(1 * s, size - rh - 1 * s, rw, rh);
        }
        if (!this.hasExit(room.exits.se, room) && !this.hasExit(room.exits.s, room) && !this.hasExit(room.exits.e, room)) {
            drawRoof(size - rw - 1 * s, size - rh - 1 * s, rw, rh);
        }
    }

    private drawShopTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        rand: () => number,
        pack: ResolvedPack
    ) {
        // Warm timber floorboards
        g.fillStyle = pack.wood;
        g.fillRect(0, 0, size, size);
        const plankH = 4 * s;
        for (let y = 0; y < size; y += plankH) {
            g.fillStyle = (rand() - 0.5) > 0 ? "rgba(255,235,190,0.08)" : "rgba(0,0,0,0.12)";
            g.fillRect(0, y, size, plankH);
            g.strokeStyle = "rgba(24, 14, 8, 0.55)";
            g.lineWidth = Math.max(0.7, 0.55 * s);
            g.beginPath();
            g.moveTo(0, y);
            g.lineTo(size, y);
            g.stroke();
        }

        // Merchant awning / golden counter icon
        const awX = 8 * s;
        const awY = 6.5 * s;
        const awW = 16 * s;
        const awH = 6.5 * s;
        g.fillStyle = "rgba(0,0,0,0.4)";
        g.fillRect(awX + 1 * s, awY + 1.2 * s, awW, awH);
        for (let i = 0; i < 4; i++) {
            g.fillStyle = i % 2 === 0 ? "#b5802d" : "#e3cfa4";
            g.fillRect(awX + i * (awW / 4), awY, awW / 4, awH);
        }
        g.strokeStyle = "#2b190d";
        g.lineWidth = Math.max(0.8, 0.7 * s);
        g.strokeRect(awX, awY, awW, awH);

        // Warm gold lantern shimmer
        const glow = g.createRadialGradient(16 * s, 18 * s, 1 * s, 16 * s, 18 * s, 11 * s);
        glow.addColorStop(0, "rgba(255, 210, 95, 0.30)");
        glow.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = glow;
        g.fillRect(0, 0, size, size);
    }

    private drawDesertTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        rand: () => number,
        pack: ResolvedPack,
        variant: number
    ) {
        g.fillStyle = pack.sand;
        g.fillRect(0, 0, size, size);

        // Wind-sculpted sand dunes
        for (let i = 0; i < 3; i++) {
            const dy = (6 + i * 10 + (variant % 3)) * s;
            g.strokeStyle = "rgba(85, 58, 22, 0.32)";
            g.lineWidth = Math.max(1.2, 1.5 * s);
            g.beginPath();
            g.moveTo(0, dy);
            g.bezierCurveTo(10 * s, dy - 3 * s, 22 * s, dy + 3 * s, size, dy - 1 * s);
            g.stroke();

            g.strokeStyle = "rgba(255, 245, 210, 0.25)";
            g.lineWidth = Math.max(0.8, 0.8 * s);
            g.beginPath();
            g.moveTo(0, dy - 1.2 * s);
            g.bezierCurveTo(10 * s, dy - 4.2 * s, 22 * s, dy + 1.8 * s, size, dy - 2.2 * s);
            g.stroke();
        }

        // Occasional sandstone boulder
        if (variant % 2 === 1) {
            g.fillStyle = "rgba(110, 78, 42, 0.65)";
            g.beginPath();
            g.ellipse((9 + rand() * 14) * s, (9 + rand() * 14) * s, 2.2 * s, 1.6 * s, rand() * 3, 0, Math.PI * 2);
            g.fill();
        }
    }

    private drawAirTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        rand: () => number,
        _pack: ResolvedPack
    ) {
        const grad = g.createLinearGradient(0, 0, 0, size);
        grad.addColorStop(0, "#243b5c");
        grad.addColorStop(1, "#3f658f");
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);

        // Soft top-down clouds
        for (let i = 0; i < 5; i++) {
            const cx = (5 + rand() * 22) * s;
            const cy = (5 + rand() * 22) * s;
            const r = (3.5 + rand() * 4.5) * s;
            g.fillStyle = "rgba(235, 246, 255, 0.26)";
            g.beginPath();
            g.arc(cx, cy, r, 0, Math.PI * 2);
            g.fill();
        }
        // Subtle wind lines
        g.strokeStyle = "rgba(230, 245, 255, 0.35)";
        g.lineWidth = Math.max(0.8, 0.7 * s);
        g.beginPath();
        g.moveTo(4 * s, 16 * s);
        g.quadraticCurveTo(16 * s, 12 * s, 28 * s, 16 * s);
        g.stroke();
    }

    private drawDeathTrapTile(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        rand: () => number,
        pack: ResolvedPack
    ) {
        this.drawFlagstoneFloor(g, size, s, rand, pack, 0, true);

        // Unmistakable red & gold Death Trap warning (red is exclusive to DTs)
        g.fillStyle = "rgba(185, 20, 20, 0.52)";
        g.fillRect(0, 0, size, size);

        g.strokeStyle = "#ff2b2b";
        g.lineWidth = Math.max(1.8, 2.0 * s);
        g.strokeRect(4.2 * s, 4.2 * s, 23.6 * s, 23.6 * s);

        // Deep jagged abyssal pit / crimson warning square + bold X
        const cx = 16 * s;
        const cy = 16 * s;
        g.fillStyle = "#140406";
        g.beginPath();
        g.arc(cx, cy, 8.2 * s, 0, Math.PI * 2);
        g.fill();

        g.strokeStyle = "#ffd24d";
        g.lineWidth = Math.max(1.2, 1.25 * s);
        g.beginPath();
        g.arc(cx, cy, 8.8 * s, 0, Math.PI * 2);
        g.stroke();

        // Bold crimson-orange X mark
        g.strokeStyle = "#ff453a";
        g.lineWidth = Math.max(1.6, 1.8 * s);
        g.beginPath();
        g.moveTo(10.8 * s, 10.8 * s);
        g.lineTo(21.2 * s, 21.2 * s);
        g.moveTo(21.2 * s, 10.8 * s);
        g.lineTo(10.8 * s, 21.2 * s);
        g.stroke();
    }

    private drawBattlemapWalls(
        g: CanvasRenderingContext2D,
        size: number,
        s: number,
        m: number,
        room: Room,
        rType: RoomType,
        pack: ResolvedPack
    ) {
        const w = 2.6 * s;
        const shadow = 1.8 * s;
        const inner = size - m * 2;
        const openN = this.hasExit(room.exits.n, room);
        const openS = this.hasExit(room.exits.s, room);
        const openW = this.hasExit(room.exits.w, room);
        const openE = this.hasExit(room.exits.e, room);
        const jamb = 9.2 * s;

        const drawWallSegment = (x: number, y: number, ww: number, hh: number) => {
            g.fillStyle = "rgba(0, 0, 0, 0.48)";
            g.fillRect(x + shadow * 0.4, y + shadow * 0.5, ww, hh);

            g.fillStyle = pack.wallSide;
            g.fillRect(x, y, ww, hh);

            const inset = Math.max(0.7, 0.55 * s);
            g.fillStyle = rType === RoomType.Underground ? pack.stoneDark : pack.wallTop;
            g.fillRect(x + inset, y + inset, Math.max(0, ww - inset * 2), Math.max(0, hh - inset * 2));

            g.fillStyle = pack.wallHighlight;
            g.globalAlpha = 0.45;
            g.fillRect(x + inset, y + inset, Math.max(0, ww - inset * 2), Math.max(0.7, 0.6 * s));
            g.globalAlpha = 1;
        };

        if (!openN) {
            drawWallSegment(m, m, inner, w);
        } else {
            drawWallSegment(m, m, jamb, w);
            drawWallSegment(size - m - jamb, m, jamb, w);
        }

        if (!openS) {
            drawWallSegment(m, size - m - w, inner, w);
        } else {
            drawWallSegment(m, size - m - w, jamb, w);
            drawWallSegment(size - m - jamb, size - m - w, jamb, w);
        }

        if (!openW) {
            drawWallSegment(m, m, w, inner);
        } else {
            drawWallSegment(m, m, w, jamb);
            drawWallSegment(m, size - m - jamb, w, jamb);
        }

        if (!openE) {
            drawWallSegment(size - m - w, m, w, inner);
        } else {
            drawWallSegment(size - m - w, m, w, jamb);
            drawWallSegment(size - m - w, size - m - jamb, w, jamb);
        }
    }

    private drawOutdoorEdgeShading(g: CanvasRenderingContext2D, size: number, s: number, m: number, room: Room, _pack: ResolvedPack) {
        const edge = 2.0 * s;
        const inner = size - m * 2;
        g.fillStyle = "rgba(0, 0, 0, 0.26)";
        if (!this.hasExit(room.exits.n, room)) g.fillRect(m, m, inner, edge);
        if (!this.hasExit(room.exits.s, room)) g.fillRect(m, size - m - edge, inner, edge);
        if (!this.hasExit(room.exits.w, room)) g.fillRect(m, m, edge, inner);
        if (!this.hasExit(room.exits.e, room)) g.fillRect(size - m - edge, m, edge, inner);
    }

    private drawDiagonalExits(
        g: CanvasRenderingContext2D,
        s: number,
        room: Room,
        pack: ResolvedPack,
        selEx: RoomExit | null,
        selRev: RoomExit | null
    ) {
        const diags: [ExitDir, number, number, number, number][] = [
            [ExitDir.NorthWest, 0, 0, 7 * s, 7 * s],
            [ExitDir.NorthEast, 32 * s, 0, 25 * s, 7 * s],
            [ExitDir.SouthWest, 0, 32 * s, 7 * s, 25 * s],
            [ExitDir.SouthEast, 32 * s, 32 * s, 25 * s, 25 * s],
        ];
        for (const [dir, x1, y1, x2, y2] of diags) {
            const ex = room.exits[dir];
            if (!this.hasExit(ex, room)) continue;
            const isSel = ex === selEx || ex === selRev;
            g.save();
            g.lineCap = "round";
            g.strokeStyle = "#080605";
            g.lineWidth = Math.max(3.6, 5.2 * s);
            g.beginPath();
            g.moveTo(x1, y1);
            g.lineTo(x2, y2);
            g.stroke();

            g.strokeStyle = isSel ? "#4a82ff" : pack.bridgeColor;
            g.lineWidth = Math.max(2.2, 3.0 * s);
            g.beginPath();
            g.moveTo(x1, y1);
            g.lineTo(x2, y2);
            g.stroke();
            g.restore();
        }
        void pack;
    }

    private drawSelectedExitIndicators(
        g: CanvasRenderingContext2D,
        s: number,
        room: Room,
        selEx: RoomExit | null,
        selRev: RoomExit | null
    ) {
        if (!selEx && !selRev) return;
        const cardinals: [ExitDir, number, number, number, number][] = [
            [ExitDir.North, 16 * s, 0, 16 * s, 8 * s],
            [ExitDir.South, 16 * s, 24 * s, 16 * s, 32 * s],
            [ExitDir.West, 0, 16 * s, 8 * s, 16 * s],
            [ExitDir.East, 24 * s, 16 * s, 32 * s, 16 * s],
        ];
        for (const [dir, x1, y1, x2, y2] of cardinals) {
            const ex = room.exits[dir];
            if (ex && (ex === selEx || ex === selRev)) {
                g.save();
                g.strokeStyle = "rgba(65, 130, 255, 0.95)";
                g.lineWidth = Math.max(2, 2.5 * s);
                g.beginPath();
                g.moveTo(x1, y1);
                g.lineTo(x2, y2);
                g.stroke();
                g.restore();
            }
        }
    }

    private drawBattlemapDoors(g: CanvasRenderingContext2D, s: number, room: Room, pack: ResolvedPack, highContrast: boolean) {
        const drawDoorRect = (x: number, y: number, w: number, h: number, horiz: boolean, ex: RoomExit | undefined) => {
            if (!ex || ex.type === ExitType.Normal) return;
            const locked = ex.type === ExitType.Locked;
            g.save();
            if (highContrast) {
                // High-contrast unmistakable bars even at 28% zoom:
                // Door = bright amber-orange bar; Locked = bright sky-cyan bar + protruding gold padlock square
                const pad = 1.0 * s;
                g.fillStyle = "#000000";
                g.fillRect(x - pad, y - pad, w + pad * 2, h + pad * 2);

                g.fillStyle = locked ? "#2ec8ff" : "#f59f2a";
                g.fillRect(x, y, w, h);

                g.strokeStyle = "#ffffff";
                g.lineWidth = Math.max(0.7, 0.55 * s);
                g.strokeRect(x, y, w, h);

                const cx = x + w / 2;
                const cy = y + h / 2;
                if (locked) {
                    const lk = 4.2 * s;
                    g.fillStyle = "#000000";
                    g.fillRect(cx - lk / 2 - 0.8 * s, cy - lk / 2 - 0.8 * s, lk + 1.6 * s, lk + 1.6 * s);
                    g.fillStyle = "#ffe047";
                    g.fillRect(cx - lk / 2, cy - lk / 2, lk, lk);
                } else {
                    // Crisp dark center latch line
                    g.fillStyle = "#1c0f04";
                    if (horiz) {
                        g.fillRect(cx - 0.9 * s, y + 0.4 * s, 1.8 * s, h - 0.8 * s);
                    } else {
                        g.fillRect(x + 0.4 * s, cy - 0.9 * s, w - 0.8 * s, 1.8 * s);
                    }
                }
            } else {
                // Soft integrated tabletop style
                g.fillStyle = "#160e08";
                g.fillRect(x - 0.7 * s, y - 0.7 * s, w + 1.4 * s, h + 1.4 * s);
                g.fillStyle = locked ? "#2f5a75" : pack.wood;
                g.fillRect(x, y, w, h);
                g.strokeStyle = locked ? "#ffd25a" : "#d9a959";
                g.lineWidth = Math.max(0.85, 0.75 * s);
                g.strokeRect(x, y, w, h);
                g.fillStyle = locked ? "#ffe066" : "#ebd096";
                g.beginPath();
                g.arc(x + w / 2, y + h / 2, Math.max(1.1, (locked ? 1.35 : 0.95) * s), 0, Math.PI * 2);
                g.fill();
            }
            g.restore();
        };

        const bw = highContrast ? 12.4 * s : 10.6 * s;
        const bt = highContrast ? 3.8 * s : 2.8 * s;
        const bo = (32 * s - bw) / 2;
        drawDoorRect(bo, 0.3 * s, bw, bt, true, room.exits.n);
        drawDoorRect(bo, 31.7 * s - bt, bw, bt, true, room.exits.s);
        drawDoorRect(0.3 * s, bo, bt, bw, false, room.exits.w);
        drawDoorRect(31.7 * s - bt, bo, bt, bw, false, room.exits.e);

        const drawDiagDoor = (x: number, y: number, ex: RoomExit | undefined) => {
            if (!ex || ex.type === ExitType.Normal) return;
            const locked = ex.type === ExitType.Locked;
            g.save();
            const r = (highContrast ? 3.1 : 2.4) * s;
            if (highContrast) {
                g.fillStyle = "#000000";
                g.beginPath();
                g.arc(x, y, r + 0.9 * s, 0, Math.PI * 2);
                g.fill();
                g.fillStyle = locked ? "#2ec8ff" : "#f59f2a";
                g.beginPath();
                g.arc(x, y, r, 0, Math.PI * 2);
                g.fill();
                if (locked) {
                    const lk = 2.6 * s;
                    g.fillStyle = "#ffe047";
                    g.fillRect(x - lk / 2, y - lk / 2, lk, lk);
                }
            } else {
                g.fillStyle = locked ? "#2f5a75" : pack.wood;
                g.strokeStyle = locked ? "#ffd25a" : "#e6c98a";
                g.lineWidth = Math.max(0.85, 0.75 * s);
                g.beginPath();
                g.arc(x, y, r, 0, Math.PI * 2);
                g.fill();
                g.stroke();
            }
            g.restore();
        };
        drawDiagDoor(3.2 * s, 3.2 * s, room.exits.nw);
        drawDiagDoor(28.8 * s, 3.2 * s, room.exits.ne);
        drawDiagDoor(3.2 * s, 28.8 * s, room.exits.sw);
        drawDiagDoor(28.8 * s, 28.8 * s, room.exits.se);
    }

    private drawVerticalAndSpecialMarkers(g: CanvasRenderingContext2D, s: number, room: Room, pack: ResolvedPack, highContrast: boolean) {
        // Up exit (top-left — canonical TS2 position)
        if (room.exits.u) {
            g.save();
            if (highContrast) {
                const x = 1.6 * s;
                const y = 1.6 * s;
                const w = 8.8 * s;
                const h = 8.8 * s;
                this.roundRectPath(g, x, y, w, h, 1.8 * s);
                g.fillStyle = "#ffffff";
                g.fill();
                g.strokeStyle = "#000000";
                g.lineWidth = Math.max(1.3, 1.3 * s);
                g.stroke();

                // Bold pure black UP arrow
                g.fillStyle = "#000000";
                g.beginPath();
                g.moveTo(x + w / 2, y + 1.5 * s);
                g.lineTo(x + w - 1.5 * s, y + h - 2.0 * s);
                g.lineTo(x + 1.5 * s, y + h - 2.0 * s);
                g.closePath();
                g.fill();
            } else {
                const x = 3.6 * s;
                const y = 3.6 * s;
                const w = 7.2 * s;
                const h = 7.2 * s;
                g.fillStyle = "rgba(12, 9, 7, 0.88)";
                g.fillRect(x, y, w, h);
                for (let i = 0; i < 3; i++) {
                    g.fillStyle = i === 0 ? "#d9c298" : i === 1 ? "#a8916b" : "#705f45";
                    g.fillRect(x + 0.7 * s, y + (0.9 + i * 1.9) * s, w - 1.4 * s, 1.35 * s);
                }
                g.strokeStyle = "#f2cf7e";
                g.lineWidth = Math.max(0.85, 0.75 * s);
                g.strokeRect(x, y, w, h);
                g.fillStyle = "#fff1c2";
                g.beginPath();
                g.moveTo(x + w / 2, y + 1.0 * s);
                g.lineTo(x + w - 1.4 * s, y + 4.1 * s);
                g.lineTo(x + 1.4 * s, y + 4.1 * s);
                g.closePath();
                g.fill();
            }
            g.restore();
        }

        // Down exit (bottom-left — canonical TS2 position)
        if (room.exits.d) {
            g.save();
            if (highContrast) {
                const x = 1.6 * s;
                const y = 21.6 * s;
                const w = 8.8 * s;
                const h = 8.8 * s;
                this.roundRectPath(g, x, y, w, h, 1.8 * s);
                g.fillStyle = "#ffe27a";
                g.fill();
                g.strokeStyle = "#000000";
                g.lineWidth = Math.max(1.3, 1.3 * s);
                g.stroke();

                // Bold pure black DOWN arrow
                g.fillStyle = "#000000";
                g.beginPath();
                g.moveTo(x + w / 2, y + h - 1.5 * s);
                g.lineTo(x + w - 1.5 * s, y + 2.0 * s);
                g.lineTo(x + 1.5 * s, y + 2.0 * s);
                g.closePath();
                g.fill();
            } else {
                const x = 3.6 * s;
                const y = 21.2 * s;
                const w = 7.2 * s;
                const h = 7.2 * s;
                g.fillStyle = "rgba(12, 9, 7, 0.90)";
                g.fillRect(x, y, w, h);
                for (let i = 0; i < 3; i++) {
                    g.fillStyle = i === 0 ? "#857154" : i === 1 ? "#5c4d39" : "#30271d";
                    g.fillRect(x + 0.7 * s, y + (0.9 + i * 1.9) * s, w - 1.4 * s, 1.35 * s);
                }
                g.strokeStyle = "#cfa14f";
                g.lineWidth = Math.max(0.85, 0.75 * s);
                g.strokeRect(x, y, w, h);
                g.fillStyle = "#f2cf7e";
                g.beginPath();
                g.moveTo(x + w / 2, y + h - 1.0 * s);
                g.lineTo(x + w - 1.4 * s, y + h - 4.1 * s);
                g.lineTo(x + 1.4 * s, y + h - 4.1 * s);
                g.closePath();
                g.fill();
            }
            g.restore();
        }

        // Special exit (bottom-right diamond if not already an 'other' portal)
        if (room.exits.special) {
            g.save();
            g.fillStyle = highContrast ? "#000000" : "rgba(18, 42, 54, 0.88)";
            g.strokeStyle = highContrast ? "#ffffff" : "#6ee0ff";
            g.lineWidth = Math.max(1.0, 0.9 * s);
            const r = (highContrast ? 3.4 : 2.6) * s;
            const cx = 25.0 * s;
            const cy = 24.6 * s;
            g.beginPath();
            g.moveTo(cx, cy - r);
            g.lineTo(cx + r, cy);
            g.lineTo(cx, cy + r);
            g.lineTo(cx - r, cy);
            g.closePath();
            g.fill();
            g.stroke();
            if (highContrast) {
                g.fillStyle = "#5ee7ff";
                g.beginPath();
                g.arc(cx, cy, 1.3 * s, 0, Math.PI * 2);
                g.fill();
            }
            g.restore();
        }

        // Teleport arcane 4-pointed magenta-violet star (distinct shape & color — never blue water or circle)
        if (room.teleport) {
            g.save();
            const cx = 16 * s;
            const cy = 16 * s;
            const rOut = (highContrast ? 7.6 : 6.6) * s;
            const rIn = (highContrast ? 2.6 : 2.2) * s;
            g.beginPath();
            for (let i = 0; i < 8; i++) {
                const ang = (i * Math.PI) / 4 - Math.PI / 2;
                const rad = i % 2 === 0 ? rOut : rIn;
                const px = cx + Math.cos(ang) * rad;
                const py = cy + Math.sin(ang) * rad;
                if (i === 0) g.moveTo(px, py);
                else g.lineTo(px, py);
            }
            g.closePath();
            g.fillStyle = highContrast ? "rgba(217, 94, 255, 0.88)" : "rgba(198, 118, 255, 0.58)";
            g.fill();
            g.strokeStyle = highContrast ? "#160420" : "#f0c8ff";
            g.lineWidth = Math.max(1.1, 1.05 * s);
            g.stroke();

            g.fillStyle = "#fff0ff";
            g.beginPath();
            g.arc(cx, cy, 1.4 * s, 0, Math.PI * 2);
            g.fill();
            g.restore();
        }

        void pack;
    }

    public drawPlayerToken(
        ctx: CanvasRenderingContext2D,
        rect: RpgRect,
        scale: number,
        drawTime: number,
        token: MapPlayerToken | null
    ) {
        const cx = rect.x + 16 * scale;
        const cy = rect.y + 16 * scale;
        const pulse = 0.5 + 0.5 * Math.sin(drawTime / 10);

        ctx.save();

        // Crisp emerald-gold halo illuminating current tile (no red — red is reserved for DTs)
        const auraR = (14 + pulse * 2.2) * scale;
        const aura = ctx.createRadialGradient(cx, cy, 2 * scale, cx, cy, auraR);
        aura.addColorStop(0, "rgba(72, 240, 130, 0.42)");
        aura.addColorStop(0.55, "rgba(245, 210, 120, 0.16)");
        aura.addColorStop(1, "rgba(72, 240, 130, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
        ctx.fill();

        const r = Math.max(5.8, 7.8 * scale);
        const ringColor = token?.ringColor || "#fff3b0";
        const fillColor = token?.color || "#148f44";

        const img = token?.image ? this.getImage(token.image) : null;
        if (img) {
            ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
            ctx.beginPath();
            ctx.arc(cx + 1.2 * scale, cy + 1.6 * scale, r + 0.8 * scale, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
            ctx.restore();

            ctx.strokeStyle = ringColor;
            ctx.lineWidth = Math.max(1.5, (1.5 + pulse * 0.45) * scale);
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.stroke();
        } else {
            // Unmistakable emerald-gold shield/diamond beacon (never confused with rooms, plazas or teleports)
            const drawDiamond = (ox: number, oy: number, rad: number) => {
                ctx.beginPath();
                ctx.moveTo(cx + ox, cy + oy - rad * 1.15);
                ctx.lineTo(cx + ox + rad * 1.05, cy + oy);
                ctx.lineTo(cx + ox, cy + oy + rad * 1.15);
                ctx.lineTo(cx + ox - rad * 1.05, cy + oy);
                ctx.closePath();
            };

            // Deep drop shadow
            ctx.fillStyle = "rgba(0, 0, 0, 0.82)";
            drawDiamond(1.0 * scale, 1.4 * scale, r + 1.1 * scale);
            ctx.fill();

            // Emerald radial body
            const grad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r * 1.1);
            grad.addColorStop(0, "#5cff96");
            grad.addColorStop(1, fillColor);
            ctx.fillStyle = grad;
            drawDiamond(0, 0, r);
            ctx.fill();

            // Crisp dark-then-gold bezel
            ctx.strokeStyle = "#06140c";
            ctx.lineWidth = Math.max(2.4, 2.4 * scale);
            ctx.lineJoin = "round";
            ctx.stroke();

            ctx.strokeStyle = ringColor;
            ctx.lineWidth = Math.max(1.3, (1.3 + pulse * 0.4) * scale);
            ctx.stroke();

            // Bright white center pip
            ctx.fillStyle = "#ffffff";
            drawDiamond(0, 0, r * 0.34);
            ctx.fill();
        }

        ctx.restore();
    }

    public drawRoomEntities(
        ctx: CanvasRenderingContext2D,
        rect: RpgRect,
        scale: number,
        entities: MapRoomEntity[]
    ) {
        if (!entities || entities.length === 0) return;

        const corners: [number, number][] = [
            [rect.x + 25.5 * scale, rect.y + 6.5 * scale],
            [rect.x + 25.5 * scale, rect.y + 25.5 * scale],
            [rect.x + 6.5 * scale, rect.y + 25.5 * scale],
            [rect.x + 6.5 * scale, rect.y + 6.5 * scale],
        ];

        const maxVisible = entities.length > 4 ? 3 : entities.length;
        const r = Math.max(3, 3.6 * scale);

        const kindColor = (kind?: MapEntityKind, custom?: string): string => {
            if (custom) return custom;
            switch (kind) {
                case "hostile":
                    return "#d93636";
                case "boss":
                    return "#ff4d2e";
                case "ally":
                    return "#3cb863";
                case "npc":
                    return "#e3b24c";
                case "item":
                    return "#5bb8f5";
                default:
                    return "#b8a37f";
            }
        };

        ctx.save();
        for (let i = 0; i < maxVisible; i++) {
            const ent = entities[i];
            const [cx, cy] = corners[i];
            const clr = kindColor(ent.kind, ent.color);

            // Shadow
            ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
            ctx.beginPath();
            ctx.arc(cx + 0.6 * scale, cy + 0.8 * scale, r + 0.6 * scale, 0, Math.PI * 2);
            ctx.fill();

            // Portrait or colored pip
            const img = ent.image ? this.getImage(ent.image) : null;
            if (img) {
                ctx.save();
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.clip();
                ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
                ctx.restore();
            } else {
                ctx.fillStyle = clr;
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.fill();
            }

            // Ring / Boss gold double ring
            ctx.strokeStyle = ent.kind === "boss" ? "#ffd25a" : "#120d0a";
            ctx.lineWidth = Math.max(1, 0.9 * scale);
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.stroke();

            // Mini HP arc if hpPct provided
            if (typeof ent.hpPct === "number" && ent.hpPct >= 0 && ent.hpPct <= 100) {
                const pct = Math.max(0, Math.min(1, ent.hpPct / 100));
                ctx.strokeStyle = pct > 0.5 ? "#5be37a" : pct > 0.25 ? "#f0b43c" : "#ff4545";
                ctx.lineWidth = Math.max(1.1, 1.0 * scale);
                ctx.beginPath();
                ctx.arc(cx, cy, r + 1.1 * scale, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
                ctx.stroke();
            }
        }

        // Overflow +N badge
        if (entities.length > 4) {
            const extra = entities.length - 3;
            const [cx, cy] = corners[3];
            ctx.fillStyle = "rgba(18, 12, 8, 0.9)";
            ctx.strokeStyle = "#f5d182";
            ctx.lineWidth = Math.max(0.9, 0.8 * scale);
            ctx.beginPath();
            ctx.arc(cx, cy, r + 0.6 * scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#fff1c7";
            ctx.font = `bold ${Math.max(8, Math.round(4.6 * scale))}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(`+${extra}`, cx, cy + 0.5);
        }

        ctx.restore();
    }
}
