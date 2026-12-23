<script lang="ts">
    import {
        DECORATION_LIST,
        getDecorationLayerStyle,
        type BaseShrimpId,
        type DecorationId,
    } from "#lib/utils/decoration.js";
    import {
        SHRIMP_COLOR_OPTIONS,
        SHRIMP_SPEED_OPTIONS,
        type RenderedShrimp,
        type Shrimp,
        type ShrimpColorId,
        type ShrimpSpeedLevel,
    } from "#lib/types/shrimp.js";
    import ShrimpInfoCard from "#lib/components/ShrimpInfoCard.svelte";

    const shrimpModules = import.meta.glob<string>(
        "../lib/assets/shrimps/*.{png,webp,jpg,jpeg,gif,svg}",
        {
            eager: true,
            import: "default",
        },
    );

    const shrimpSrcByBase = Object.fromEntries(
        Object.entries(shrimpModules).map(([path, src]) => {
            const file = path.split("/").pop() ?? "";
            const id = file.replace(/\.[^.]+$/, "") as BaseShrimpId;
            return [id, src];
        }),
    ) as Record<BaseShrimpId, string>;

    const decorationById = Object.fromEntries(
        DECORATION_LIST.map((item) => [item.id, item]),
    ) as Record<DecorationId, (typeof DECORATION_LIST)[number]>;

    const colorFilterById = Object.fromEntries(
        SHRIMP_COLOR_OPTIONS.map((c) => [c.id, c.filter]),
    ) as Record<ShrimpColorId, string>;

    const PALE_BASE_SET = new Set<BaseShrimpId>(["base-04", "base-07"]);

    function getShrimpColorFilter(
        color: ShrimpColorId,
        base: BaseShrimpId,
    ): string | undefined {
        if (color === "rgb") return undefined;
        const baseFilter = colorFilterById[color];
        if (!baseFilter || color === "original" || color === "grayscale") {
            return baseFilter || undefined;
        }
        return PALE_BASE_SET.has(base)
            ? `sepia(1) saturate(2.5) ${baseFilter}`
            : baseFilter;
    }

    const glowByColor = Object.fromEntries(
        SHRIMP_COLOR_OPTIONS.map((c) => [c.id, c.glow]),
    ) as Record<ShrimpColorId, string>;

    const wraperSpeedByLevel = Object.fromEntries(
        SHRIMP_SPEED_OPTIONS.map((s) => [s.level, s.wraperSpeed]),
    ) as Record<ShrimpSpeedLevel, number>;

    let { data } = $props();

    let hoveredShrimp = $state<Shrimp | null>(null);
    let pinnedShrimp = $state<Shrimp | null>(null);
    let searchInput = $state("");
    let searchQuery = $state("");

    const activeShrimp = $derived(hoveredShrimp ?? pinnedShrimp);
    const isPinned = $derived(
        pinnedShrimp !== null && activeShrimp?.id === pinnedShrimp.id,
    );

    const BARE_BASE_SET = new Set<BaseShrimpId>([
        "base-01",
        "base-02",
        "base-03",
        "base-04",
        "base-05",
        "base-06",
    ]);

    const populationStats = $derived.by(() => {
        const total = data.shrimps.length;
        let bare = 0;
        for (const shrimp of data.shrimps) {
            if (BARE_BASE_SET.has(shrimp.base)) bare += 1;
        }
        const shell = total - bare;
        const barePct = total > 0 ? Math.round((bare / total) * 1000) / 10 : 0;
        const shellPct = total > 0 ? Math.round((100 - barePct) * 10) / 10 : 0;
        return { total, bare, shell, barePct, shellPct };
    });

    const hasSearch = $derived(searchQuery.length > 0);
    const matchedIds = $derived.by(() => {
        const q = searchQuery.toLowerCase();
        if (!q) return new Set<string>();
        const ids = new Set<string>();
        for (const shrimp of data.shrimps) {
            const nameMatch = shrimp.name?.toLowerCase().includes(q) ?? false;
            const ownerMatch = shrimp.owner.toLowerCase().includes(q);
            if (nameMatch || ownerMatch) {
                ids.add(shrimp.id);
            }
        }
        return ids;
    });

    function applySearch() {
        searchQuery = searchInput.trim();
        if (!searchQuery) return;
        const firstMatch = layout.shrimps.find((s) => matchedIds.has(s.id));
        if (firstMatch) {
            const el = document.querySelector(`[data-shrimp-id="${firstMatch.id}"]`);
            el?.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    }

    function handleSearchSubmit(event: SubmitEvent) {
        event.preventDefault();
        applySearch();
    }

    function clearSearch() {
        searchInput = "";
        searchQuery = "";
    }

    function togglePin(shrimp: Shrimp) {
        pinnedShrimp = pinnedShrimp?.id === shrimp.id ? null : shrimp;
    }

    function handleWindowKeydown(event: KeyboardEvent) {
        if (event.key === "Escape" && pinnedShrimp) {
            pinnedShrimp = null;
        }
    }

    function createRng(seed: number) {
        let state = seed >>> 0;
        return () => {
            state = (state + 0x6d2b79f5) >>> 0;
            let t = Math.imul(state ^ (state >>> 15), 1 | state);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    const SHRIMP_SIZE = 200;
    const MIN_DISTANCE = 220;

    let containerWidth = $state(1200);
    let sortByProminence = $state(false);

    // คำนวณความเด่นกุ้งว่าเราแต่งตัวให้น้องแค่ไหน
    function getProminenceScore(shrimp: Shrimp): number {
        let score = 0;
        if (shrimp.name?.trim()) score += 3;
        if (shrimp.hat !== null) score += 2;
        if (shrimp.handheld !== null) score += 2;
        if (shrimp.color === "rgb") score += 3;
        else if (shrimp.color !== "original") score += 2;
        if (shrimp.base !== "base-01" && shrimp.base !== "base-07") score += 1;
        if (shrimp.speed !== 3) score += 1;
        return score;
    }

    const layout = $derived.by(() => {
        const rand = createRng(data.seed);
        const usableWidth = Math.max(containerWidth, SHRIMP_SIZE + 40);
        const padX = 20;
        const maxX = Math.max(padX, usableWidth - SHRIMP_SIZE - padX);

        const placed: RenderedShrimp[] = [];
        let currentMaxY = 600;
        const minDistSq = MIN_DISTANCE * MIN_DISTANCE;

        const ordered = [...data.shrimps];
        for (let i = ordered.length - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
        }

        if (sortByProminence) {
            ordered.sort((a, b) => getProminenceScore(b) - getProminenceScore(a));
        }

        for (const shrimp of ordered) {
            const delay = rand() * 1.5;
            const flip: -1 | 1 = rand() < 0.5 ? -1 : 1;

            let x = padX;
            let y = 0;
            let found = false;

            if (sortByProminence) {
                // วางจากบนลงล่าง เพื่อให้กุ้งที่เด่นสุดอยู่ด้านบนเสมอ
                for (let band = 0; band < 120; band++) {
                    const bandMinY = band * 60;
                    const bandMaxY = bandMinY + 90;
                    for (let attempt = 0; attempt < 24; attempt++) {
                        const candX = padX + rand() * (maxX - padX);
                        const candY = bandMinY + rand() * (bandMaxY - bandMinY);

                        let overlaps = false;
                        for (let j = placed.length - 1; j >= 0; j--) {
                            const p = placed[j];
                            const dx = candX - p.x;
                            const dy = candY - p.y;
                            if (dx * dx + dy * dy < minDistSq) {
                                overlaps = true;
                                break;
                            }
                        }

                        if (!overlaps) {
                            x = candX;
                            y = candY;
                            found = true;
                            break;
                        }
                    }
                    if (found) break;
                }
            } else {
                for (let attempt = 0; attempt < 120; attempt++) {
                    // ค่อย ๆ ขยายความสูงลงล่างเมื่อพื้นที่แน่นขึ้น
                    const searchHeight =
                        currentMaxY + Math.floor(attempt / 25) * 260;
                    const candX = padX + rand() * (maxX - padX);
                    const candY = rand() * searchHeight;

                    let overlaps = false;
                    for (let j = placed.length - 1; j >= 0; j--) {
                        const p = placed[j];
                        const dx = candX - p.x;
                        const dy = candY - p.y;
                        if (dx * dx + dy * dy < minDistSq) {
                            overlaps = true;
                            break;
                        }
                    }

                    if (!overlaps) {
                        x = candX;
                        y = candY;
                        found = true;
                        break;
                    }
                }
            }

            if (!found) {
                x = padX + rand() * (maxX - padX);
                y = currentMaxY + 120;
            }

            if (y + SHRIMP_SIZE > currentMaxY) {
                currentMaxY = y + SHRIMP_SIZE;
            }

            placed.push({
                ...shrimp,
                x: Math.round(x),
                y: Math.round(y),
                flip,
                delay,
                zIndex: Math.floor(y),
            });
        }

        return {
            shrimps: placed,
            height: Math.round(currentMaxY + 120),
        };
    });
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<header class="page-header">
    <section>
        <h1>บ่อกุ้งเต้นบ้านเต่า</h1>
        <p>
            สามารถปรับแต่งกุ้งเต้นของคุณได้ที่
            <a
                href="https://discord.gg/taopundit"
                target="_blank"
                rel="noopener noreferrer"
            >
                discord.gg/taopundit
            </a>
        </p>
        <p>
            สนับสนุนค่าดูแลรักษาบ่อกุ้งเต้น
            <a
                href="https://taopundit.club/support"
                target="_blank"
                rel="noopener noreferrer"
            >
                taopundit.club/support
            </a>
        </p>
    </section>
    <section class="stats-section" aria-label="สถิติประชากรกุ้งเต้น">
        <h2>ประชากรกุ้งเต้นทั้งหมด {populationStats.total} ตัว</h2>
        <div class="stats-row">
            <span>กุ้งแกะเปลือก <strong>{populationStats.bare}</strong> ตัว ({populationStats.barePct.toFixed(1)}%)</span>
            :
            <span>กุ้งทั้งเปลือก <strong>{populationStats.shell}</strong> ตัว ({populationStats.shellPct.toFixed(1)}%)</span>
        </div>
        <div class="stats-bar" aria-hidden="true">
            <div class="bar-bare" style:width={`${populationStats.barePct}%`}></div>
            <div class="bar-shell" style:width={`${populationStats.shellPct}%`}></div>
        </div>
    </section>
    <section class="search-section">
        <form class="search-form" onsubmit={handleSearchSubmit}>
            <label for="shrimp-search">ค้นหากุ้งเต้นของคุณ</label>
            <div class="search-controls">
                <input
                    type="text"
                    id="shrimp-search"
                    placeholder="ชื่อกุ้งเต้น หรือชื่อเจ้าของ"
                    bind:value={searchInput}
                    oninput={() => (searchQuery = searchInput.trim())}
                />
                <button type="submit">ค้นหา</button>
                <button type="button" onclick={clearSearch}>ล้าง</button>
                <button
                    type="button"
                    class:active={sortByProminence}
                    aria-pressed={sortByProminence}
                    onclick={() => (sortByProminence = !sortByProminence)}
                >
                    {sortByProminence ? "กำลังเรียงตามความเด่น" : "เรียงตามความเด่น"}
                </button>
            </div>
            {#if hasSearch}
                <span class="search-status">
                    {matchedIds.size > 0
                        ? `พบ ${matchedIds.size} ตัว`
                        : "ไม่พบกุ้งที่ค้นหา"}
                </span>
            {/if}
        </form>
    </section>
</header>

<div
    class="container"
    bind:clientWidth={containerWidth}
    style:height={`${layout.height}px`}
>
    {#each layout.shrimps as shrimp (shrimp.id)}
        {@const wraperSpeed = wraperSpeedByLevel[shrimp.speed]}
        {@const innerSpeed = wraperSpeed / 2}
        {@const colorFilter = getShrimpColorFilter(shrimp.color, shrimp.base)}
        {@const displayName = shrimp.name || `กุ้งของ ${shrimp.owner}`}
        {@const isMatched = hasSearch && matchedIds.has(shrimp.id)}
        {@const isDimmed = hasSearch && !isMatched}
        <div
            class="shrimp-wraper"
            class:selected={pinnedShrimp?.id === shrimp.id}
            class:matched={isMatched}
            class:dimmed={isDimmed}
            data-shrimp-id={shrimp.id}
            role="button"
            tabindex="0"
            aria-label={`${displayName} เจ้าของ ${shrimp.owner}`}
            style:--delay={`${shrimp.delay}s`}
            style:--wraper-speed={`${wraperSpeed}s`}
            style:--flip={shrimp.flip}
            style:--glow={glowByColor[shrimp.color]}
            style:left={`${shrimp.x}px`}
            style:top={`${shrimp.y}px`}
            style:z-index={pinnedShrimp?.id === shrimp.id
                ? 9999
                : isMatched
                  ? 9997
                  : shrimp.zIndex}
            onpointerenter={() => (hoveredShrimp = shrimp)}
            onpointerleave={() => {
                if (hoveredShrimp?.id === shrimp.id) hoveredShrimp = null;
            }}
            onfocus={() => (hoveredShrimp = shrimp)}
            onblur={() => {
                if (hoveredShrimp?.id === shrimp.id) hoveredShrimp = null;
            }}
            onclick={() => togglePin(shrimp)}
            onkeydown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    togglePin(shrimp);
                }
            }}
        >
            <div
                class="shrimp-inner"
                style:--delay={`${shrimp.delay}s`}
                style:--inner-speed={`${innerSpeed}s`}
            >
                <img
                    class="shrimp-base"
                    class:rgb={shrimp.color === "rgb"}
                    class:rgb-pale={shrimp.color === "rgb" && PALE_BASE_SET.has(shrimp.base)}
                    src={shrimpSrcByBase[shrimp.base]}
                    alt={`${displayName} (${shrimp.owner})`}
                    width="200"
                    height="200"
                    draggable="false"
                    style:filter={colorFilter}
                />
                {#if shrimp.hat}
                    <img
                        class="decoration-layer"
                        src={decorationById[shrimp.hat].src}
                        alt={decorationById[shrimp.hat].label}
                        draggable="false"
                        style={getDecorationLayerStyle(shrimp.hat, shrimp.base)}
                    />
                {/if}
                {#if shrimp.handheld}
                    <img
                        class="decoration-layer"
                        src={decorationById[shrimp.handheld].src}
                        alt={decorationById[shrimp.handheld].label}
                        draggable="false"
                        style={getDecorationLayerStyle(
                            shrimp.handheld,
                            shrimp.base,
                        )}
                    />
                {/if}
            </div>
        </div>
        <span
            class="shrimp-label"
            class:visible={hoveredShrimp?.id === shrimp.id ||
                pinnedShrimp?.id === shrimp.id ||
                isMatched}
            style:left={`${shrimp.x + SHRIMP_SIZE / 2}px`}
            style:top={`${shrimp.y - 8}px`}
            aria-hidden="true"
        >
            {shrimp.name ?? 'กุ้งไร้นาม'}
        </span>
    {/each}
</div>

<ShrimpInfoCard
    shrimp={activeShrimp}
    pinned={isPinned}
    onclose={() => {
        pinnedShrimp = null;
        hoveredShrimp = null;
    }}
/>

<div class="wt-rising-bubbles-background" aria-hidden="true">
    <span></span><span></span><span></span><span></span><span></span><span
    ></span><span></span><span></span><span></span><span></span>
</div>

<style>
    .page-header {
        position: relative;
        z-index: 2;
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: 1rem;
        margin: 1rem;
        color: #ffffff;
        text-shadow: 0 2px 10px rgba(0, 0, 0, 0.55);
    }

    .page-header h1 {
        margin: 0;
    }

    .page-header p {
        margin: 0.25rem 0 0;
    }

    .page-header a {
        color: inherit;
    }

    .stats-section {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
        min-width: 240px;
    }

    .stats-section h2 {
        margin: 0;
        font-size: 1rem;
        font-weight: 600;
    }

    .stats-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.9rem;
        font-size: 0.88rem;
    }

    .stats-bar {
        display: flex;
        height: 6px;
        width: 100%;
        border-radius: 999px;
        overflow: hidden;
        background: rgba(255, 255, 255, 0.25);
    }

    .bar-bare {
        background: #fdba74;
    }

    .bar-shell {
        background: #f87171;
    }

    .search-form {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
    }

    .search-form label {
        font-size: 0.9rem;
    }

    .search-controls {
        display: flex;
        gap: 0.4rem;
        align-items: center;
    }

    .search-controls input {
        padding: 0.45rem 0.7rem;
        border: 1px solid rgba(255, 255, 255, 0.4);
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.92);
        color: #111827;
        font-size: 0.9rem;
        min-width: 190px;
    }

    .search-controls button {
        padding: 0.45rem 0.8rem;
        border: 1px solid rgba(255, 255, 255, 0.35);
        border-radius: 8px;
        background: rgba(15, 23, 42, 0.75);
        color: #ffffff;
        font-size: 0.9rem;
        cursor: pointer;
    }

    .search-controls button:hover {
        background: rgba(15, 23, 42, 0.95);
    }

    .search-controls button.active {
        background: #ffffff;
        color: #0f172a;
        border-color: #ffffff;
        font-weight: 600;
    }

    .search-status {
        font-size: 0.85rem;
        color: #e0f2fe;
    }

    .container {
        position: relative;
        z-index: 1;
        width: 100%;
        margin-top: 90px;
        overflow-x: clip;
    }

    .shrimp-wraper,
    .shrimp-inner {
        transform-origin: bottom center;
    }

    .shrimp-wraper {
        position: absolute;
        width: fit-content;
        scale: var(--flip) 1;
        cursor: pointer;
        outline: none;
        user-select: none;
        -webkit-user-select: none;
        -webkit-tap-highlight-color: transparent;
        transition:
            opacity 0.22s ease,
            filter 0.22s ease;
        animation: rotate var(--wraper-speed) ease-in-out var(--delay) infinite
            both;
    }

    .shrimp-wraper.dimmed {
        opacity: 0.4;
        filter: brightness(0.7);
    }

    .shrimp-wraper:hover,
    .shrimp-wraper:focus,
    .shrimp-wraper:focus-visible {
        z-index: 9998 !important;
    }

    .shrimp-wraper:hover .shrimp-inner,
    .shrimp-wraper:focus .shrimp-inner,
    .shrimp-wraper:focus-visible .shrimp-inner,
    .shrimp-wraper.selected .shrimp-inner,
    .shrimp-wraper.matched .shrimp-inner {
        filter: drop-shadow(0 0 3px color-mix(in srgb, var(--glow) 90%, white))
            drop-shadow(0 0 9px var(--glow)) drop-shadow(0 0 17px var(--glow));
    }

    .shrimp-label {
        position: absolute;
        z-index: 10000;
        transform: translate(-50%, -100%);
        color: #ffffff;
        font-size: 0.95rem;
        font-weight: 700;
        line-height: 1.25;
        white-space: nowrap;
        text-shadow:
            0 1px 4px rgba(0, 0, 0, 0.9),
            0 0 8px rgba(0, 0, 0, 0.75);
        pointer-events: none;
        user-select: none;
        opacity: 0;
        transition: opacity 0.15s ease;
    }

    .shrimp-label.visible {
        opacity: 1;
    }

    .shrimp-inner {
        position: relative;
        width: 200px;
        height: 200px;
        transition: filter 0.18s ease;
        animation: jump var(--inner-speed) ease-in-out var(--delay) infinite
            both;
    }

    .shrimp-base {
        display: block;
        width: 100%;
        height: 100%;
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
        -webkit-user-drag: none;
    }

    .shrimp-base.rgb {
        animation: rgb-cycle 2.5s linear infinite;
    }

    .shrimp-base.rgb.rgb-pale {
        animation: rgb-cycle-pale 2.5s linear infinite;
    }

    @keyframes rgb-cycle {
        from {
            filter: hue-rotate(0deg) saturate(1.5);
        }
        to {
            filter: hue-rotate(360deg) saturate(1.5);
        }
    }

    @keyframes rgb-cycle-pale {
        from {
            filter: sepia(1) saturate(3) hue-rotate(0deg);
        }
        to {
            filter: sepia(1) saturate(3) hue-rotate(360deg);
        }
    }

    .decoration-layer {
        position: absolute;
        object-fit: contain;
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
        -webkit-user-drag: none;
    }

    @keyframes rotate {
        from,
        to {
            rotate: 10deg;
        }
        45%,
        55% {
            rotate: -10deg;
        }
    }

    @keyframes jump {
        0%,
        20% {
            translate: 0 0;
        }
        50% {
            translate: 0 -30%;
        }
        80%,
        100% {
            translate: 0 0;
        }

        0% {
            scale: 1 1;
        }
        20% {
            scale: 1.08 0.9;
        }
        50% {
            scale: 1 1.1;
        }
        80% {
            scale: 1.08 0.9;
        }
        100% {
            scale: 1 1;
        }
    }

    /* Rising Bubbles Background, from https://www.webtopic.com/backgrounds/rising-bubbles-background/ */
    .wt-rising-bubbles-background {
        --wt-bubble: #bae6fd;
        --wt-speed: 10s;
        --wt-size: 18px;
        --wt-sway: 26px;
        position: fixed;
        inset: 0;
        z-index: 0;
        overflow: hidden;
        pointer-events: none;
        background: transparent;
    }
    .wt-rising-bubbles-background span {
        position: absolute;
        bottom: -40px;
        left: var(--_x);
        width: calc(var(--wt-size) * var(--_k));
        aspect-ratio: 1;
        border-radius: 50%;
        border: 1px solid color-mix(in srgb, var(--wt-bubble) 55%, transparent);
        background: radial-gradient(
            circle at 30% 28%,
            rgb(255 255 255 / 0.55) 0 10%,
            color-mix(in srgb, var(--wt-bubble) 18%, transparent) 32%,
            color-mix(in srgb, var(--wt-bubble) 4%, transparent)
        );
        transform: translateY(0);
        animation:
            wt-rising-bubbles-background-rise calc(var(--wt-speed) / var(--_k))
                linear infinite,
            wt-rising-bubbles-background-sway calc(var(--wt-speed) * 0.3)
                ease-in-out infinite alternate;
        animation-delay: calc(var(--wt-speed) * var(--_d)), 0s;
    }
    .wt-rising-bubbles-background span:nth-child(1) {
        --_x: 6%;
        --_k: 0.65;
        --_d: -0.1;
    }
    .wt-rising-bubbles-background span:nth-child(2) {
        --_x: 16%;
        --_k: 1.25;
        --_d: -0.55;
    }
    .wt-rising-bubbles-background span:nth-child(3) {
        --_x: 27%;
        --_k: 0.45;
        --_d: -0.8;
    }
    .wt-rising-bubbles-background span:nth-child(4) {
        --_x: 38%;
        --_k: 0.9;
        --_d: -0.3;
    }
    .wt-rising-bubbles-background span:nth-child(5) {
        --_x: 49%;
        --_k: 1.6;
        --_d: -0.95;
    }
    .wt-rising-bubbles-background span:nth-child(6) {
        --_x: 58%;
        --_k: 0.55;
        --_d: -0.45;
    }
    .wt-rising-bubbles-background span:nth-child(7) {
        --_x: 68%;
        --_k: 1.1;
        --_d: -0.7;
    }
    .wt-rising-bubbles-background span:nth-child(8) {
        --_x: 78%;
        --_k: 0.75;
        --_d: -0.2;
    }
    .wt-rising-bubbles-background span:nth-child(9) {
        --_x: 87%;
        --_k: 1.35;
        --_d: -0.6;
    }
    .wt-rising-bubbles-background span:nth-child(10) {
        --_x: 94%;
        --_k: 0.4;
        --_d: -0.9;
    }
    @keyframes wt-rising-bubbles-background-rise {
        from {
            transform: translateY(0);
            opacity: 0;
        }
        10% {
            opacity: 0.75;
        }
        85% {
            opacity: 0.75;
        }
        to {
            transform: translateY(-110dvh);
            opacity: 0;
        }
    }
    @keyframes wt-rising-bubbles-background-sway {
        from {
            margin-left: calc(var(--wt-sway) * -0.5);
        }
        to {
            margin-left: calc(var(--wt-sway) * 0.5);
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .wt-rising-bubbles-background span {
            animation: none;
            opacity: 0.5;
            transform: translateY(calc(100dvh * var(--_d)));
        }
    }
</style>
