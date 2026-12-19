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
    expect(match.defuseSpike()).toBe(true);
    expect(match.state.winner).toBe('defense');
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
