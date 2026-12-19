export type TeamSide = 'attack' | 'defense';
export type RoundPhase = 'buy' | 'live' | 'planted' | 'ended' | 'match-ended';
export type RoundWinner = TeamSide | 'draw';

export interface TacticalMatchState {
  phase: RoundPhase;
  round: number;
  attackScore: number;
  defenseScore: number;
  side: TeamSide;
  credits: number;
  buyTime: number;
  roundTime: number;
  spikePlanted: boolean;
  spikeTime: number;
  defuseTime: number;
  attackersAlive: number;
  defendersAlive: number;
  winner: RoundWinner | null;
  matchWinner: TeamSide | null;
}

/** Local rules foundation for an original 5v5 tactical mode. Server authority is required for online play. */
export class TacticalMatch {
  readonly state: TacticalMatchState = {
    phase: 'buy', round: 1, attackScore: 0, defenseScore: 0, side: 'attack',
    credits: 800, buyTime: 15, roundTime: 100, spikePlanted: false,
    spikeTime: 0, defuseTime: 0, attackersAlive: 5, defendersAlive: 5, winner: null, matchWinner: null,
  };

  step(dt: number) {
    const s = this.state;
    const elapsed = Math.max(0, dt);
    if (s.phase === 'buy') {
      s.buyTime = Math.max(0, s.buyTime - elapsed);
      if (s.buyTime === 0) s.phase = 'live';
      return;
    }
    if (s.phase === 'live') {
      s.roundTime = Math.max(0, s.roundTime - elapsed);
      if (s.attackersAlive === 0) this.endRound('defense');
      else if (s.defendersAlive === 0) this.endRound('attack');
      else if (s.roundTime === 0) this.endRound('defense');
      return;
    }
    if (s.phase === 'planted') {
      // Resolve team elimination before objective timers to prevent a dead team
      // from winning through a defuse that completes on the same simulation tick.
      if (s.defendersAlive === 0) { this.endRound('attack'); return; }
      if (s.attackersAlive === 0) { this.endRound('defense'); return; }

      s.spikeTime = Math.max(0, s.spikeTime - elapsed);
      if (s.spikeTime === 0) { this.endRound('attack'); return; }

      if (s.defuseTime > 0) {
        s.defuseTime = Math.max(0, s.defuseTime - elapsed);
        if (s.defuseTime === 0) this.endRound('defense');
      }
    }
  }

  plantSpike() {
    const s = this.state;
    if (s.phase !== 'live' || s.side !== 'attack' || s.spikePlanted || s.roundTime <= 0) return false;
    s.spikePlanted = true;
    s.spikeTime = 45;
    s.phase = 'planted';
    return true;
  }

  startDefuse() {
    const s = this.state;
    if (s.phase !== 'planted' || s.defendersAlive <= 0 || s.defuseTime > 0) return false;
    s.defuseTime = 5;
    return true;
  }

  cancelDefuse() {
    if (this.state.phase !== 'planted' || this.state.defuseTime <= 0) return false;
    this.state.defuseTime = 0;
    return true;
  }

  setAlive(attackers: number, defenders: number) {
    this.state.attackersAlive = Math.max(0, Math.min(5, Math.floor(attackers)));
    this.state.defendersAlive = Math.max(0, Math.min(5, Math.floor(defenders)));
  }

  eliminate(side: TeamSide) {
    const s = this.state;
    if (side === 'attack') s.attackersAlive = Math.max(0, s.attackersAlive - 1);
    else s.defendersAlive = Math.max(0, s.defendersAlive - 1);
    if (s.phase === 'live' || s.phase === 'planted') this.step(0);
  }

  private endRound(winner: TeamSide) {
    const s = this.state;
    if (s.phase === 'ended' || s.phase === 'match-ended') return;
    s.winner = winner;
    if (winner === 'attack') s.attackScore++;
    else s.defenseScore++;
    s.credits = Math.min(9000, s.credits + (winner === s.side ? 3000 : 1900));
    if (s.attackScore >= 13 || s.defenseScore >= 13) {
      s.matchWinner = s.attackScore > s.defenseScore ? 'attack' : 'defense';
      s.phase = 'match-ended';
      return;
    }
    s.phase = 'ended';
  }

  nextRound() {
    const s = this.state;
    if (s.phase !== 'ended') return false;
    s.round++;
    if (s.round === 13) s.side = s.side === 'attack' ? 'defense' : 'attack';
    s.phase = 'buy';
    s.buyTime = 15;
    s.roundTime = 100;
    s.spikePlanted = false;
    s.spikeTime = 0;
    s.defuseTime = 0;
    s.attackersAlive = 5;
    s.defendersAlive = 5;
    s.winner = null;
    return true;
  }

  buy(cost: number) {
    const price = Math.floor(cost);
    if (this.state.phase !== 'buy' || !Number.isFinite(cost) || price <= 0 || price > this.state.credits) return false;
    this.state.credits -= price;
    return true;
  }
}
