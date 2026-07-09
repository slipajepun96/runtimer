<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\Participant;
use Illuminate\Http\Request;

class ParticipantController extends Controller
{
    public function store(Request $request, Event $event)
    {
        abort_if($event->user_id !== $request->user()->id, 403);
        abort_if($event->status !== 'pending', 422, 'Cannot add participants to a started or finished event.');

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'bib_number' => 'nullable|string|max:50',
        ]);

        $event->participants()->create($validated);

        return back();
    }

    public function finish(Request $request, Event $event, Participant $participant)
    {
        abort_if($event->user_id !== $request->user()->id, 403);
        abort_if($event->status !== 'active', 422);
        abort_if($participant->event_id !== $event->id, 403);
        abort_if($participant->finish_time_ms !== null, 422, 'Participant already finished.');

        $validated = $request->validate([
            'finish_time_ms' => 'required|integer|min:0',
        ]);

        $participant->update(['finish_time_ms' => $validated['finish_time_ms']]);

        return back();
    }

    public function destroy(Request $request, Event $event, Participant $participant)
    {
        abort_if($event->user_id !== $request->user()->id, 403);
        abort_if($event->status !== 'pending', 422, 'Cannot remove participants from a started or finished event.');
        abort_if($participant->event_id !== $event->id, 403);

        $participant->delete();

        return back();
    }
}
