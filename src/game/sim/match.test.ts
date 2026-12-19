import { describe, expect, it } from 'vitest';
import { TacticalMatch } from './match';

describe('TacticalMatch', () => {
  it('runs a buy phase, then a live round and awards the round', () => {
    const match = new TacticalMatch();
    expect(match.buy(800)).toBe(true);
    expect(match.state.credits).toBe(0);
    match.step(15);
    expect(match.state.phase).toBe('live');
    match.setAlive(0, 5);
    match.step(0);
    expect(match.state.phase).toBe('ended');
    expect(match.state.defenseScore).toBe(1);
    expect(match.nextRound()).toBe(true);
    expect(match.state.round).toBe(2);
  });

  it('lets defenders defuse a planted spike and win the round', () => {
    const match = new TacticalMatch();
    match.step(15);
    expect(match.plantSpike()).toBe(true);
    expect(match.state.phase).toBe('planted');
    expect(match.startDefuse()).toBe(true);
    match.step(4.9);
    expect(match.state.phase).toBe('planted');
    match.step(0.1);
    expect(match.state.winner).toBe('defense');
  });

  it('allows a defender to cancel an in-progress defuse', () => {
    const match = new TacticalMatch();
    match.step(15);
    match.plantSpike();
    expect(match.startDefuse()).toBe(true);
    expect(match.cancelDefuse()).toBe(true);
    match.step(45);
    expect(match.state.winner).toBe('attack');
  });

  it('does not allow a defuse to win after all defenders are eliminated', () => {
    const match = new TacticalMatch();
    match.step(15);
    match.plantSpike();
    expect(match.startDefuse()).toBe(true);
    match.setAlive(5, 0);
    match.step(5);
    expect(match.state.winner).toBe('attack');
  });

  it('only accepts weapon purchases during buy phase and respects credits', () => {
    const match = new TacticalMatch();
    expect(match.buy(700)).toBe(true);
    expect(match.state.credits).toBe(100);
    expect(match.buy(2500)).toBe(false);
    match.step(15);
    expect(match.buy(100)).toBe(false);
  });

  it('rejects purchases that round down to zero credits', () => {
    const match = new TacticalMatch();
    expect(match.buy(0.5)).toBe(false);
    expect(match.state.credits).toBe(800);
  });

  it('switches sides at halftime and ends at 13 rounds', () => {
    const match = new TacticalMatch();
    match.step(15);
    match.setAlive(0, 5);
    match.step(0);
    for (let round = 1; round < 12; round++) {
      match.nextRound();
      match.step(15);
      match.setAlive(0, 5);
      match.step(0);
    }
    match.nextRound();
    expect(match.state.round).toBe(13);
    expect(match.state.side).toBe('defense');
    match.step(15);
    match.setAlive(0, 5);
    match.step(0);
    expect(match.state.matchWinner).toBe('defense');
    expect(match.state.phase).toBe('match-ended');
  });
});
