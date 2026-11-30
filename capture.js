// Recording is scheduled in audio frames, never by speech or signal level.
export function recordingPlan(method,now,rate){const countdown=method==='countdown',start=now+(countdown?.04:0),beat=60/80;return {start,beat,go:start+(countdown?3*beat:0),at:Math.ceil((start+(countdown?3*beat:0))*rate),beats:countdown?3:0};}
