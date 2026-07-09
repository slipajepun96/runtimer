<?php

namespace App\Http\Controllers;

use App\Models\Event;
use Illuminate\Http\Request;
use Inertia\Inertia;

class EventController extends Controller
{
    public function index(Request $request)
    {
        $events = Event::where('user_id', $request->user()->id)
            ->withCount('participants')
            ->latest()
            ->get();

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
            'user_id' => $request->user()->id,
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
        ]);

        foreach ($validated['participants'] ?? [] as $p) {
            $event->participants()->create($p);
        }

        return redirect()->route('events.show', $event);
    }

    public function show(Request $request, Event $event)
    {
        abort_if($event->user_id !== $request->user()->id, 403);

        $event->load('participants');

        return Inertia::render('events/show', [
            'event' => $event,
        ]);
    }

    public function start(Request $request, Event $event)
    {
        abort_if($event->user_id !== $request->user()->id, 403);
        abort_if($event->participants()->count() === 0, 422, 'Add at least one participant before starting.');

        $event->update([
            'status' => 'active',
            'started_at' => now(),
        ]);

        $event->participants()->update(['finish_time_ms' => null]);

        return redirect()->route('events.timer', $event);
    }

    public function timer(Request $request, Event $event)
    {
        abort_if($event->user_id !== $request->user()->id, 403);
        abort_if($event->status === 'pending', 403);

        $event->load('participants');

        return Inertia::render('events/timer', [
            'event' => $event,
        ]);
    }

    public function finish(Request $request, Event $event)
    {
        abort_if($event->user_id !== $request->user()->id, 403);

        $event->update(['status' => 'finished']);

        return redirect()->route('events.timer', $event);
    }

    public function duplicate(Request $request, Event $event)
    {
        abort_if($event->user_id !== $request->user()->id, 403);

        $event->load('participants');

        $copy = Event::create([
            'user_id' => $request->user()->id,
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

    public function destroy(Request $request, Event $event)
    {
        abort_if($event->user_id !== $request->user()->id, 403);

        $event->delete();

        return redirect()->route('events.index');
    }
}
