import { Head, Link, router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, Flag, Share2, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { index as eventsIndex, show as eventsShow, batchFinish as eventsBatchFinish } from '@/routes/events';

type Participant = {
    id: number;
    name: string;
    bib_number: string | null;
    finish_time_ms: number | null;
};

type Event = {
    id: number;
    name: string;
    description: string | null;
    status: 'pending' | 'active' | 'finished';
    started_at: string | null;
    participants: Participant[];
};

type Props = {
    event: Event;
};

function formatTime(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const centiseconds = Math.floor((ms % 1000) / 10);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
}

function formatTimeVerbose(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const centiseconds = Math.floor((ms % 1000) / 10);
    if (hours > 0) {
        return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
    }
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
}

export default function EventTimer({ event }: Props) {
    const startedAtMs = event.started_at ? new Date(event.started_at).getTime() : null;
    const [elapsedMs, setElapsedMs] = useState(() =>
        startedAtMs ? Math.max(0, Date.now() - startedAtMs) : 0,
    );
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const wakeLockRef = useRef<WakeLockSentinel | null>(null);

    // Finish times stored locally (participantId → ms from start) so recording
    // works offline. Persisted in localStorage to survive accidental refreshes.
    const LOCAL_KEY = `runtimer_finishes_${event.id}`;
    const [localFinishes, setLocalFinishes] = useState<Record<number, number>>(() => {
        if (event.status !== 'active') return {};
        try {
            const raw = localStorage.getItem(LOCAL_KEY);
            return raw ? (JSON.parse(raw) as Record<number, number>) : {};
        } catch {
            return {};
        }
    });

    // Effective finish time: local value takes precedence over server value
    const getFinishMs = (p: Participant): number | null =>
        localFinishes[p.id] !== undefined ? localFinishes[p.id] : p.finish_time_ms;

    useEffect(() => {
        if (event.status !== 'active' || !startedAtMs) return;

        intervalRef.current = setInterval(() => {
            setElapsedMs(Math.max(0, Date.now() - startedAtMs));
        }, 10);

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [event.status]);

    // Keep screen awake while event is active
    useEffect(() => {
        if (event.status !== 'active') return;
        if (!('wakeLock' in navigator)) return;

        const acquire = async () => {
            try {
                wakeLockRef.current = await navigator.wakeLock.request('screen');
            } catch {
                // Wake lock not granted (e.g. low battery, permission denied)
            }
        };

        acquire();

        // Re-acquire when tab becomes visible again (browser releases lock on hide)
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') acquire();
        };
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            document.removeEventListener('visibilitychange', onVisibilityChange);
            wakeLockRef.current?.release().catch(() => {});
            wakeLockRef.current = null;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [event.status]);

    const handleParticipantFinish = (participant: Participant) => {
        if (getFinishMs(participant) !== null) return;
        const finishMs = Math.max(0, Date.now() - (startedAtMs ?? Date.now()));
        const updated = { ...localFinishes, [participant.id]: finishMs };
        setLocalFinishes(updated);
        try { localStorage.setItem(LOCAL_KEY, JSON.stringify(updated)); } catch {}
    };

    const handleFinishEvent = () => {
        if (!confirm('Save all results and end this event?')) return;
        const results = Object.entries(localFinishes).map(([id, finish_time_ms]) => ({
            participant_id: Number(id),
            finish_time_ms,
        }));
        router.post(eventsBatchFinish(event.id), { results }, {
            onSuccess: () => { try { localStorage.removeItem(LOCAL_KEY); } catch {} },
        });
    };

    const running = event.participants.filter((p) => getFinishMs(p) === null);
    const finished = event.participants
        .filter((p) => getFinishMs(p) !== null)
        .map((p) => ({ ...p, finish_time_ms: getFinishMs(p)! }))
        .sort((a, b) => a.finish_time_ms - b.finish_time_ms);

    const isActive = event.status === 'active';

    const handleShare = useCallback(async () => {
        const finishers = event.participants
            .filter((p) => p.finish_time_ms !== null)
            .sort((a, b) => (a.finish_time_ms ?? 0) - (b.finish_time_ms ?? 0));

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const W = 640;
        const rowH = 54;
        const padX = 44;
        const headerH = 160;
        const footerH = 56;
        const H = headerH + Math.max(finishers.length, 1) * rowH + footerH;

        const canvas = document.createElement('canvas');
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        const ctx = canvas.getContext('2d')!;
        ctx.scale(dpr, dpr);

        // Background
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, W, H);

        // Top accent bar
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(0, 0, W, 5);

        // Event name
        ctx.fillStyle = '#f1f5f9';
        ctx.font = 'bold 26px ui-sans-serif, system-ui, sans-serif';
        const maxNameW = W - padX * 2;
        let nameText = event.name;
        while (ctx.measureText(nameText).width > maxNameW && nameText.length > 4) {
            nameText = nameText.slice(0, -1);
        }
        if (nameText !== event.name) nameText += '…';
        ctx.fillText(nameText, padX, 58);

        // Subtitle
        ctx.fillStyle = '#64748b';
        ctx.font = '15px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText('Final Results', padX, 86);
        const dateStr = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
        ctx.fillText(dateStr, padX, 108);

        // Divider
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX, 128);
        ctx.lineTo(W - padX, 128);
        ctx.stroke();

        // Medal colours
        const medals = ['#f59e0b', '#9ca3af', '#b45309'];

        if (finishers.length === 0) {
            ctx.fillStyle = '#475569';
            ctx.font = '15px ui-sans-serif, system-ui, sans-serif';
            ctx.fillText('No finishers recorded.', padX, headerH + 28);
        } else {
            finishers.forEach((p, i) => {
                const y = headerH + i * rowH;

                // Subtle zebra stripe
                if (i % 2 === 0) {
                    ctx.fillStyle = 'rgba(255,255,255,0.03)';
                    ctx.fillRect(0, y, W, rowH);
                }

                // Rank
                ctx.fillStyle = i < 3 ? medals[i] : '#475569';
                ctx.font = `bold 15px ui-monospace, monospace`;
                const rankStr = `${i + 1}.`;
                ctx.fillText(rankStr, padX, y + 34);

                // Name
                ctx.fillStyle = i === 0 ? '#f1f5f9' : '#94a3b8';
                ctx.font = `${i === 0 ? 'bold ' : ''}15px ui-sans-serif, system-ui, sans-serif`;
                let pName = p.bib_number ? `#${p.bib_number}  ${p.name}` : p.name;
                const maxPW = W - padX * 2 - 120;
                while (ctx.measureText(pName).width > maxPW && pName.length > 4) {
                    pName = pName.slice(0, -1);
                }
                if (pName !== (p.bib_number ? `#${p.bib_number}  ${p.name}` : p.name)) pName += '…';
                ctx.fillText(pName, padX + 36, y + 34);

                // Time
                ctx.fillStyle = i === 0 ? '#22c55e' : '#64748b';
                ctx.font = `bold 15px ui-monospace, monospace`;
                const timeStr = formatTime(p.finish_time_ms!);
                const tw = ctx.measureText(timeStr).width;
                ctx.fillText(timeStr, W - padX - tw, y + 34);
            });
        }

        // Footer branding
        ctx.fillStyle = '#334155';
        ctx.font = '13px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText('RunTimer', padX, H - 18);

        const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/png'));
        const filename = `${event.name.replace(/[^a-z0-9]/gi, '_')}_results.png`;
        const file = new File([blob], filename, { type: 'image/png' });

        if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({ title: `${event.name} — Results`, files: [file] });
        } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();
            URL.revokeObjectURL(url);
        }
    }, [event]);

    return (
        <>
            <Head title={`Timer — ${event.name}`} />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="sm" asChild>
                        <Link href={eventsShow(event.id)}>
                            <ChevronLeft className="mr-1 h-4 w-4" />
                            Back
                        </Link>
                    </Button>
                    <div className="flex-1">
                        <h1 className="text-xl font-bold">{event.name}</h1>
                    </div>
                    {isActive && (
                        <Button variant="destructive" size="sm" onClick={handleFinishEvent}>
                            <Square className="mr-2 h-4 w-4" />
                            End Event
                        </Button>
                    )}
                    {event.status === 'finished' && (
                        <>
                            <Button size="sm" variant="outline" onClick={handleShare}>
                                <Share2 className="mr-2 h-4 w-4" />
                                Share Results
                            </Button>
                            <Badge variant="outline" className="text-sm">
                                Finished
                            </Badge>
                        </>
                    )}
                </div>

                {/* Timer display */}
                <div className="flex flex-col items-center justify-center rounded-xl border bg-card py-10 shadow-sm">
                    <p className="text-muted-foreground mb-2 text-sm font-medium uppercase tracking-widest">
                        {isActive ? 'Elapsed Time' : 'Final Time'}
                    </p>
                    <div className="font-mono text-6xl font-bold tabular-nums tracking-tight md:text-7xl">
                        {event.status === 'finished' && finished.length > 0
                            ? formatTimeVerbose(finished[finished.length - 1].finish_time_ms ?? 0)
                            : formatTimeVerbose(elapsedMs)}
                    </div>
                    {isActive && (
                        <p className="text-muted-foreground mt-3 text-sm">
                            Click a participant's name when they cross the finish line
                        </p>
                    )}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Running participants */}
                    <div className="rounded-xl border bg-card p-5 shadow-sm">
                        <h2 className="mb-4 flex items-center gap-2 font-semibold">
                            <span className="relative flex h-2.5 w-2.5">
                                {isActive && (
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
                                )}
                                <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${isActive ? 'bg-green-500' : 'bg-muted-foreground'}`} />
                            </span>
                            Running{' '}
                            <span className="text-muted-foreground font-normal">({running.length})</span>
                        </h2>

                        {running.length === 0 ? (
                            <p className="text-muted-foreground text-center text-sm py-6">
                                All participants have finished!
                            </p>
                        ) : (
                            <div className="grid gap-2 sm:grid-cols-2">
                                {running.map((p) => (
                                    <button
                                        key={p.id}
                                        disabled={!isActive}
                                        onClick={() => handleParticipantFinish(p)}
                                        className={[
                                            'flex items-center gap-2 rounded-lg border px-4 py-3 text-left transition-all',
                                            isActive
                                                ? 'cursor-pointer border-green-200 bg-green-50 hover:border-green-400 hover:bg-green-100 active:scale-95 dark:border-green-900 dark:bg-green-950/30 dark:hover:bg-green-900/40'
                                                : 'cursor-default border-muted bg-muted/40',
                                        ].join(' ')}
                                    >
                                        {p.bib_number && (
                                            <span className="font-mono text-xs text-green-700 dark:text-green-400">
                                                #{p.bib_number}
                                            </span>
                                        )}
                                        <span className="flex-1 font-medium">{p.name}</span>
                                        {isActive && (
                                            <Flag className="h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Finished participants */}
                    <div className="rounded-xl border bg-card p-5 shadow-sm">
                        <h2 className="mb-4 font-semibold">
                            Finished{' '}
                            <span className="text-muted-foreground font-normal">({finished.length})</span>
                        </h2>

                        {finished.length === 0 ? (
                            <p className="text-muted-foreground text-center text-sm py-6">
                                No one has finished yet.
                            </p>
                        ) : (
                            <ul className="divide-y">
                                {finished.map((p, index) => (
                                    <li key={p.id} className="flex items-center gap-3 py-3">
                                        <span className="text-muted-foreground w-6 text-right font-mono text-sm">
                                            {index + 1}.
                                        </span>
                                        {p.bib_number && (
                                            <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 font-mono text-xs">
                                                #{p.bib_number}
                                            </span>
                                        )}
                                        <span className="flex-1 font-medium">{p.name}</span>
                                        <span className="font-mono text-sm font-semibold tabular-nums">
                                            {formatTime(p.finish_time_ms!)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

EventTimer.layout = {
    breadcrumbs: [
        { title: 'Events', href: eventsIndex() },
    ],
};
