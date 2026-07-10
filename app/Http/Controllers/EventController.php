<?php

namespace App\Http\Controllers;

use App\Models\Event;
use Illuminate\Http\Request;
use Inertia\Inertia;

class EventController extends Controller
{
    public function index()
    {
        $events = Event::withCount('participants')->latest()->get();

        return Inertia::render('events/index', [
            'events' => $events,
        ]);
    }

    public function create()
    {
        return Inertia::render('events/create');
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'participants' => 'array',
            'participants.*.name' => 'required|string|max:255',
            'participants.*.bib_number' => 'nullable|string|max:50',
        ]);

        $event = Event::create([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
        ]);

        foreach ($validated['participants'] ?? [] as $p) {
            $event->participants()->create($p);
        }

        return redirect()->route('events.show', $event);
    }

    public function show(Event $event)
    {
        $event->load('participants');

        return Inertia::render('events/show', [
            'event' => $event,
        ]);
    }

    public function start(Event $event)
    {
        abort_if($event->participants()->count() === 0, 422, 'Add at least one participant before starting.');

        $event->update([
            'status' => 'active',
            'started_at' => now(),
        ]);

        $event->participants()->update(['finish_time_ms' => null]);

        return redirect()->route('events.timer', $event);
    }

    public function timer(Event $event)
    {
        abort_if($event->status === 'pending', 403);

        $event->load('participants');

        return Inertia::render('events/timer', [
            'event' => $event,
        ]);
    }

    public function finish(Event $event)
    {
        $event->update(['status' => 'finished']);

        return redirect()->route('events.timer', $event);
    }

    public function batchFinish(Request $request, Event $event)
    {
        abort_if($event->status !== 'active', 422, 'Event is not active.');

        $validated = $request->validate([
            'results' => 'array',
            'results.*.participant_id' => 'required|integer',
            'results.*.finish_time_ms' => 'required|integer|min:0',
        ]);

        foreach ($validated['results'] ?? [] as $result) {
            // Scope to this event's participants to prevent cross-event tampering
            $event->participants()
                ->where('id', $result['participant_id'])
                ->update(['finish_time_ms' => $result['finish_time_ms']]);
        }

        $event->update(['status' => 'finished']);

        return redirect()->route('events.timer', $event);
    }

    public function duplicate(Event $event)
    {
        $event->load('participants');

        $copy = Event::create([
            'name' => $event->name . ' (Copy)',
            'description' => $event->description,
        ]);

        foreach ($event->participants as $participant) {
            $copy->participants()->create([
                'name' => $participant->name,
                'bib_number' => $participant->bib_number,
            ]);
        }

        return redirect()->route('events.show', $copy);
    }

    public function destroy(Event $event)
    {
        $event->delete();

        return redirect()->route('events.index');
    }
}
