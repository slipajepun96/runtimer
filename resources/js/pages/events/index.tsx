import { Head, Link, router } from '@inertiajs/react';
import { PlusCircle, Play, Trophy, Trash2, Timer, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { index as eventsIndex, create as eventsCreate, show as eventsShow, timer as eventsTimer, destroy as eventsDestroy, duplicate as eventsDuplicate } from '@/routes/events';
import { dashboard } from '@/routes';

type Event = {
    id: number;
    name: string;
    description: string | null;
    status: 'pending' | 'active' | 'finished';
    participants_count: number;
    created_at: string;
};

type Props = {
    events: Event[];
};

const statusConfig = {
    pending: { label: 'Pending', variant: 'secondary' as const },
    active: { label: 'Active', variant: 'default' as const },
    finished: { label: 'Finished', variant: 'outline' as const },
};

export default function EventsIndex({ events }: Props) {
    return (
        <>
            <Head title="Events" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">Running Events</h1>
                        <p className="text-muted-foreground text-sm">Manage your running events and record finish times.</p>
                    </div>
                    <Button asChild>
                        <Link href={eventsCreate()}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            New Event
                        </Link>
                    </Button>
                </div>

                {events.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed py-16">
                        <Timer className="text-muted-foreground mb-4 h-12 w-12" />
                        <h2 className="mb-1 text-lg font-semibold">No events yet</h2>
                        <p className="text-muted-foreground mb-4 text-sm">Create your first running event to get started.</p>
                        <Button asChild>
                            <Link href={eventsCreate()}>
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Create Event
                            </Link>
                        </Button>
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {events.map((event) => (
                            <div
                                key={event.id}
                                className="flex flex-col gap-3 rounded-xl border bg-card p-5 shadow-sm"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <h2 className="line-clamp-1 font-semibold">{event.name}</h2>
                                    <Badge variant={statusConfig[event.status].variant}>
                                        {statusConfig[event.status].label}
                                    </Badge>
                                </div>

                                {event.description && (
                                    <p className="text-muted-foreground line-clamp-2 text-sm">{event.description}</p>
                                )}

                                <p className="text-muted-foreground text-sm">
                                    {event.participants_count} participant{event.participants_count !== 1 ? 's' : ''}
                                </p>

                                <div className="mt-auto flex gap-2">
                                    {event.status === 'active' ? (
                                        <Button size="sm" className="flex-1" asChild>
                                            <Link href={eventsTimer(event.id)}>
                                                <Play className="mr-1 h-3 w-3" />
                                                Resume Timer
                                            </Link>
                                        </Button>
                                    ) : event.status === 'finished' ? (
                                        <Button size="sm" variant="outline" className="flex-1" asChild>
                                            <Link href={eventsTimer(event.id)}>
                                                <Trophy className="mr-1 h-3 w-3" />
                                                Results
                                            </Link>
                                        </Button>
                                    ) : (
                                        <Button size="sm" className="flex-1" asChild>
                                            <Link href={eventsShow(event.id)}>
                                                View
                                            </Link>
                                        </Button>
                                    )}
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        title="Duplicate event"
                                        onClick={() => router.post(eventsDuplicate(event.id))}
                                    >
                                        <Copy className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="text-destructive hover:text-destructive"
                                        onClick={() => {
                                            if (confirm(`Delete "${event.name}"?`)) {
                                                router.delete(eventsDestroy(event.id));
                                            }
                                        }}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

EventsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Events', href: eventsIndex() },
    ],
};
