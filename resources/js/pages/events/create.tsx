import { Head, Link, useForm } from '@inertiajs/react';
import { PlusCircle, Trash2, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import { store as eventsStore, index as eventsIndex } from '@/routes/events';
import { dashboard } from '@/routes';

type ParticipantField = {
    name: string;
    bib_number: string;
};

type FormData = {
    name: string;
    description: string;
    participants: ParticipantField[];
};

export default function EventCreate() {
    const { data, setData, post, processing, errors } = useForm<FormData>({
        name: '',
        description: '',
        participants: [],
    });

    const addParticipant = () => {
        setData('participants', [...data.participants, { name: '', bib_number: '' }]);
    };

    const removeParticipant = (index: number) => {
        setData(
            'participants',
            data.participants.filter((_, i) => i !== index),
        );
    };

    const updateParticipant = (index: number, field: keyof ParticipantField, value: string) => {
        const updated = data.participants.map((p, i) => (i === index ? { ...p, [field]: value } : p));
        setData('participants', updated);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(eventsStore());
    };

    return (
        <>
            <Head title="Create Event" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="sm" asChild>
                        <Link href={eventsIndex()}>
                            <ChevronLeft className="mr-1 h-4 w-4" />
                            Back
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">Create New Event</h1>
                        <p className="text-muted-foreground text-sm">Set up your running event and add participants.</p>
                    </div>
                </div>

                <form onSubmit={submit} className="mx-auto w-full max-w-2xl space-y-6">
                    {/* Event Details */}
                    <div className="rounded-xl border bg-card p-6 shadow-sm">
                        <h2 className="mb-4 text-base font-semibold">Event Details</h2>
                        <div className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="name">Event Name *</Label>
                                <Input
                                    id="name"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. City Marathon 2025"
                                    autoFocus
                                />
                                <InputError message={errors.name} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="description">Description</Label>
                                <Input
                                    id="description"
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="Optional description"
                                />
                                <InputError message={errors.description} />
                            </div>
                        </div>
                    </div>

                    {/* Participants */}
                    <div className="rounded-xl border bg-card p-6 shadow-sm">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-base font-semibold">
                                Participants{' '}
                                <span className="text-muted-foreground font-normal">({data.participants.length})</span>
                            </h2>
                            <Button type="button" variant="outline" size="sm" onClick={addParticipant}>
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Add Participant
                            </Button>
                        </div>

                        {data.participants.length === 0 ? (
                            <div className="rounded-lg border border-dashed py-8 text-center">
                                <p className="text-muted-foreground text-sm">No participants yet. Add participants to get started.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {data.participants.map((p, index) => (
                                    <div key={index} className="flex items-start gap-2">
                                        <div className="flex flex-1 gap-2">
                                            <div className="flex-1 space-y-1">
                                                <Input
                                                    placeholder="Full name *"
                                                    value={p.name}
                                                    onChange={(e) => updateParticipant(index, 'name', e.target.value)}
                                                />
                                                <InputError message={(errors as Record<string, string>)[`participants.${index}.name`]} />
                                            </div>
                                            <div className="w-28 space-y-1">
                                                <Input
                                                    placeholder="Bib #"
                                                    value={p.bib_number}
                                                    onChange={(e) => updateParticipant(index, 'bib_number', e.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="text-destructive hover:text-destructive mt-0.5 shrink-0"
                                            onClick={() => removeParticipant(index)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-3">
                        <Button variant="outline" asChild>
                            <Link href={eventsIndex()}>Cancel</Link>
                        </Button>
                        <Button type="submit" disabled={processing || !data.name.trim()}>
                            {processing ? 'Saving…' : 'Save Event'}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

EventCreate.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Events', href: eventsIndex() },
        { title: 'Create', href: '#' },
    ],
};
