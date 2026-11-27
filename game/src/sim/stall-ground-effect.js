// Aerodynamic stall polar, wing-drop buffet, ground-effect lift cushion, and prop P-factor torque.

export function computeStallEnvelope(flapsDeg) {
  if (flapsDeg >= 20) return { stallAoa: 18.0, minFlightKts: 48, flapCl: 0.42 };
  if (flapsDeg >= 10) return { stallAoa: 16.5, minFlightKts: 54, flapCl: 0.22 };
  return { stallAoa: 15.0, minFlightKts: 62, flapCl: 0.0 };
}

export function evaluateLiftDragPolar(aoaDeg, flapsDeg, gearDown, airbrake, aglM) {
  const { stallAoa, flapCl } = computeStallEnvelope(flapsDeg);
  let cl = 0.26 + 0.088 * aoaDeg + flapCl;
  if (aoaDeg > stallAoa) {
    const over = aoaDeg - stallAoa;
    cl = Math.max(0.28, (0.26 + 0.088 * stallAoa + flapCl) - over * 0.092);
  }
  const groundEffect = aglM < 14 ? 1 + 0.24 * (1 - aglM / 14) : 1.0;
  const cd0 = 0.024 + flapsDeg * 0.0023 + (gearDown ? 0.024 : 0) + (airbrake ? 0.074 : 0);
  const cdInduced = (cl * cl) / (Math.PI * 7.5 * 0.82);
  return { cl, cd: cd0 + cdInduced, groundEffect, stallAoa };
}

export function computeStallBuffet(stalling, time, throttle, iasKts) {
  const pFactorYaw = throttle * Math.max(0, 1 - iasKts / 145) * 0.075;
  if (!stalling) {
    return { pitchDrop: 0, wingDrop: 0, pFactorYaw };
  }
  return {
    pitchDrop: -0.46,
    wingDrop: Math.sin(time * 9.5) * 0.56,
    pFactorYaw,
  };
}
