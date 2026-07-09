import { Head, Link, router, useForm } from '@inertiajs/react';
import { ChevronLeft, PlusCircle, Play, Trash2, Timer, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import {
    index as eventsIndex,
    show as eventsShow,
    start as eventsStart,
    timer as eventsTimer,
    destroy as eventsDestroy,
    duplicate as eventsDuplicate,
} from '@/routes/events';
import { store as participantsStore, destroy as participantsDestroy } from '@/routes/events/participants';
import { dashboard } from '@/routes';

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

const statusConfig = {
    pending: { label: 'Pending', variant: 'secondary' as const },
    active: { label: 'Active', variant: 'default' as const },
    finished: { label: 'Finished', variant: 'outline' as const },
};

export default function EventShow({ event }: Props) {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        bib_number: '',
    });

    const addParticipant = (e: React.FormEvent) => {
        e.preventDefault();
        post(participantsStore(event.id), {
            onSuccess: () => reset(),
        });
    };

    const removeParticipant = (participantId: number) => {
        router.delete(participantsDestroy({ event: event.id, participant: participantId }));
    };

    const startEvent = () => {
        router.post(eventsStart(event.id));
    };

    const duplicateEvent = () => {
        router.post(eventsDuplicate(event.id));
    };

    const deleteEvent = () => {
        if (confirm(`Delete "${event.name}"? This cannot be undone.`)) {
            router.delete(eventsDestroy(event.id));
        }
    };

    const isPending = event.status === 'pending';

    return (
        <>
            <Head title={event.name} />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div className="flex items-start gap-3">
                    <Button variant="ghost" size="sm" asChild className="mt-1">
                        <Link href={eventsIndex()}>
                            <ChevronLeft className="mr-1 h-4 w-4" />
                            Back
                        </Link>
                    </Button>

                    <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-2xl font-bold">{event.name}</h1>
                            <Badge variant={statusConfig[event.status].variant}>
                                {statusConfig[event.status].label}
                            </Badge>
                        </div>
                        {event.description && (
                            <p className="text-muted-foreground mt-1 text-sm">{event.description}</p>
                        )}
                    </div>

                    <div className="flex gap-2">
                        {event.status === 'active' && (
                            <Button asChild>
                                <Link href={eventsTimer(event.id)}>
                                    <Timer className="mr-2 h-4 w-4" />
                                    Resume Timer
                                </Link>
                            </Button>
                        )}
                        {event.status === 'finished' && (
                            <Button variant="outline" asChild>
                                <Link href={eventsTimer(event.id)}>
                                    View Results
                                </Link>
                            </Button>
                        )}
                        {isPending && (
                            <Button
                                onClick={startEvent}
                                disabled={event.participants.length === 0}
                            >
                                <Play className="mr-2 h-4 w-4" />
                                Start Event
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            size="icon"
                            title="Duplicate event"
                            onClick={duplicateEvent}
                        >
                            <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={deleteEvent}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                <div className="mx-auto w-full max-w-2xl space-y-6">
                    {/* Participants list */}
                    <div className="rounded-xl border bg-card p-6 shadow-sm">
                        <h2 className="mb-4 text-base font-semibold">
                            Participants{' '}
                            <span className="text-muted-foreground font-normal">({event.participants.length})</span>
                        </h2>

                        {event.participants.length === 0 ? (
                            <div className="rounded-lg border border-dashed py-8 text-center">
                                <p className="text-muted-foreground text-sm">No participants yet. Add participants below.</p>
                            </div>
                        ) : (
                            <ul className="divide-y">
                                {event.participants.map((p) => (
                                    <li key={p.id} className="flex items-center gap-3 py-3">
                                        {p.bib_number && (
                                            <span className="bg-muted text-muted-foreground rounded px-2 py-0.5 font-mono text-xs">
                                                #{p.bib_number}
                                            </span>
                                        )}
                                        <span className="flex-1 font-medium">{p.name}</span>
                                        {isPending && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-destructive hover:text-destructive h-7 w-7"
                                                onClick={() => removeParticipant(p.id)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}

                        {/* Add participant form — only when pending */}
                        {isPending && (
                            <form onSubmit={addParticipant} className="mt-4 border-t pt-4">
                                <p className="mb-3 text-sm font-medium">Add Participant</p>
                                <div className="flex gap-2">
                                    <div className="flex-1 space-y-1">
                                        <Input
                                            placeholder="Full name *"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                        />
                                        <InputError message={errors.name} />
                                    </div>
                                    <div className="w-24 space-y-1">
                                        <Input
                                            placeholder="Bib #"
                                            value={data.bib_number}
                                            onChange={(e) => setData('bib_number', e.target.value)}
                                        />
                                    </div>
                                    <Button type="submit" disabled={processing || !data.name.trim()}>
                                        <PlusCircle className="mr-1 h-4 w-4" />
                                        Add
                                    </Button>
                                </div>
                            </form>
                        )}
                    </div>

                    {isPending && event.participants.length === 0 && (
                        <p className="text-muted-foreground text-center text-sm">
                            Add at least one participant before starting the event.
                        </p>
                    )}

                    {isPending && event.participants.length > 0 && (
                        <Button className="w-full" size="lg" onClick={startEvent}>
                            <Play className="mr-2 h-4 w-4" />
                            Start Event
                        </Button>
                    )}
                </div>
            </div>
        </>
    );
}

EventShow.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Events', href: eventsIndex() },
    ],
};
