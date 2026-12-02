(() => {
  'use strict';

  const root = document.documentElement;
  const track = document.querySelector('.track');
  const stage = document.querySelector('.stage');
  const blue = document.querySelector('.blue');
  const gold = document.querySelector('.gold');
  const jump = document.querySelector('.jump');
  const label = jump.querySelector('.jump-label');
  const arrow = jump.querySelector('.arrow');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 26rem)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const segment = (phase, from, to) => clamp((phase - from) / (to - from));
  const smooth = value => value * value * (3 - 2 * value);

  // Monotone cubic tracks pass through measured frames without stopping at
  // every keyframe or overshooting between them.
  function motionTrack(points) {
    const spans = points.slice(1).map((point, i) => point[0] - points[i][0]);
    const slopes = points.slice(1).map((point, i) => (point[1] - points[i][1]) / spans[i]);
    const tangents = points.map((point, i) => {
      if (i === 0 || i === points.length - 1) return 0;
      if (slopes[i - 1] * slopes[i] <= 0) return 0;
      const a = 2 * spans[i] + spans[i - 1];
      const b = spans[i] + 2 * spans[i - 1];
      return (a + b) / (a / slopes[i - 1] + b / slopes[i]);
    });
    return position => {
      if (position <= points[0][0]) return points[0][1];
      const last = points.length - 1;
      if (position >= points[last][0]) return points[last][1];
      let i = 0;
      while (position > points[i + 1][0]) i++;
      const t = (position - points[i][0]) / spans[i];
      const t2 = t * t;
      const t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * points[i][1]
        + (t3 - 2 * t2 + t) * spans[i] * tangents[i]
        + (-2 * t3 + 3 * t2) * points[i + 1][1]
        + (t3 - t2) * spans[i] * tangents[i + 1];
    };
  }
  const heroLift = motionTrack([
    [0, 0], [0.129, 0.065], [0.198, 0.101], [0.265, 0.150],
    [0.328, 0.215], [0.389, 0.303], [0.446, 0.425],
    [0.500, 0.590], [0.555, 0.850], [0.620, 1.150], [0.680, 1.250]
  ]);
  const blueOpacity = motionTrack([
    [0, 1], [0.328, 1], [0.389, 0.66], [0.446, 0.401],
    [0.499, 0.23], [0.553, 0.185], [0.602, 0.147], [0.800, 0]
  ]);
  // Blue is composited above colour. These values preserve the measured
  // effective colour intensity as that upper layer becomes transparent.
  const colourOpacity = motionTrack([
    [0, 0], [0.328, 0], [0.389, 0.40], [0.553, 0.40],
    [0.602, 0.44], [0.800, 0.86], [1.000, 0.94], [1.240, 1]
  ]);

  let frame = 0;
  let start = 0;
  let height = 1;
  let width = 1;
  let distance = 1;
  let phase = 0;
  let previousTarget = 0;
  let lastTime = 0;
  let direction = 1;
  let returnAmount = 0;

  const px = value => value.toFixed(2) + 'px';
  const deg = value => value.toFixed(3) + 'deg';
  function set(name, value) { stage.style.setProperty(name, value); }

  function paint() {
    const lift = heroLift(phase);
    const intro = 1 - Math.pow(1 - segment(phase, .32, 1.24), 3);
    const bend = Math.pow(1 - intro, 1.05) * smooth(segment(phase, .25, .45));
    const returning = returnAmount * Math.exp(-Math.pow((phase - .408) / .08, 2));
    const settled = smooth(segment(phase, .60, 1));
    set('--lift', px(-height * lift));
    set('--blur', px(width * .0075 * Math.pow(segment(phase, 0, .60), 2)));
    set('--ink', 1 - Math.pow(segment(phase, .38, .60), 3));
    set('--lead', px(-width * .0875 * returning));
    set('--tilt', deg(3.76 * returning));
    set('--trail', px(width * .0406 * returning));
    set('--separation', px(height * .0833 * Math.pow(segment(phase, 0, .50), 3)));
    set('--blue', blueOpacity(phase));
    set('--warm', colourOpacity(phase));
    set('--zoom', 1 + .10 * segment(phase, .05, .75));
    set('--warm-zoom', 1.10 - .10 * settled);
    set('--warm-blur', px(height * .0583 * (1 - smooth(segment(phase, .60, .80)))));
    set('--rise', px(height * 1.14 * (1 - intro)));
    set('--bend', deg(-25.1 * bend));
    set('--intro', smooth(segment(phase, .28, .40)));
    set('--progress', clamp(phase * height / distance));

    const second = phase >= .55;
    blue.inert = second;
    gold.inert = !second;
    if (jump.dataset.second !== String(second)) {
      jump.dataset.second = String(second);
      label.textContent = second ? 'Back to start' : 'Next scene';
      arrow.textContent = second ? '↑' : '↓';
    }
  }

  function targetPhase() {
    return clamp((window.scrollY - start) / distance) * distance / height;
  }

  function render(now) {
    frame = 0;
    const target = targetPhase();
    if (target !== previousTarget) direction = Math.sign(target - previousTarget);
    previousTarget = target;
    const elapsed = lastTime ? Math.min(now - lastTime, 64) : 16.67;
    lastTime = now;
    const reverse = direction < 0 ? 1 : 0;
    phase += (target - phase) * (1 - Math.exp(-elapsed / 72));
    returnAmount += (reverse - returnAmount) * (1 - Math.exp(-elapsed / 85));
    if (Math.abs(target - phase) < .0001) phase = target;
    if (Math.abs(reverse - returnAmount) < .0001) returnAmount = reverse;
    paint();
    if (phase !== target || returnAmount !== reverse) queueFrame();
    else lastTime = 0;
  }

  function queueFrame() {
    if (motion.matches && !frame) frame = requestAnimationFrame(render);
  }

  function measure() {
    if (!motion.matches) return;
    start = track.getBoundingClientRect().top + window.scrollY;
    height = Math.max(stage.clientHeight, 1);
    width = stage.clientWidth;
    distance = Math.max(track.offsetHeight - height, 1);
    phase = previousTarget = targetPhase();
    paint();
  }

  function configure() {
    cancelAnimationFrame(frame);
    frame = lastTime = returnAmount = 0;
    direction = 1;
    root.classList.toggle('motion', motion.matches);
    jump.hidden = !motion.matches;
    blue.inert = gold.inert = false;
    measure();
  }

  jump.addEventListener('click', () => {
    window.scrollTo({ top: jump.dataset.second === 'true' ? start : start + distance, behavior: 'smooth' });
  });
  window.addEventListener('scroll', queueFrame, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('pageshow', measure);
  motion.addEventListener('change', configure);
  configure();
})();
