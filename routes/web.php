<?php

use App\Http\Controllers\EventController;
use App\Http\Controllers\ParticipantController;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => redirect()->route('events.index'))->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', fn () => redirect()->route('events.index'))->name('dashboard');

    Route::get('events', [EventController::class, 'index'])->name('events.index');
    Route::get('events/create', [EventController::class, 'create'])->name('events.create');
    Route::post('events', [EventController::class, 'store'])->name('events.store');
    Route::get('events/{event}', [EventController::class, 'show'])->name('events.show');
    Route::delete('events/{event}', [EventController::class, 'destroy'])->name('events.destroy');

    Route::post('events/{event}/duplicate', [EventController::class, 'duplicate'])->name('events.duplicate');
    Route::post('events/{event}/start', [EventController::class, 'start'])->name('events.start');
    Route::get('events/{event}/timer', [EventController::class, 'timer'])->name('events.timer');
    Route::post('events/{event}/finish', [EventController::class, 'finish'])->name('events.finish');

    Route::post('events/{event}/participants', [ParticipantController::class, 'store'])->name('events.participants.store');
    Route::post('events/{event}/participants/{participant}/finish', [ParticipantController::class, 'finish'])->name('events.participants.finish');
    Route::delete('events/{event}/participants/{participant}', [ParticipantController::class, 'destroy'])->name('events.participants.destroy');
});

require __DIR__.'/settings.php';
