/**
 * Mohd Mujeeb Joad - 3D Portfolio
 * Main Interactive Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  try {
    initThreeJS();
  } catch (error) {
    console.error('Failed to initialize Three.js 3D background:', error);
    const canvas = document.querySelector('#hero-3d-canvas');
    if (canvas) canvas.style.display = 'none';
  }

  try {
    initTilt();
  } catch (error) {
    console.error('Failed to initialize card tilts:', error);
  }

  try {
    initScrollReveal();
  } catch (error) {
    console.error('Failed to initialize scroll reveals:', error);
    // Force active state if reveal observer fails, avoiding blank page
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('active'));
  }

  try {
    initNavigation();
  } catch (error) {
    console.error('Failed to initialize navigation:', error);
  }

  try {
    initContactForm();
  } catch (error) {
    console.error('Failed to initialize contact form:', error);
  }
});

/**
 * 3D Particle Scene in Hero Section using Three.js
 */
function initThreeJS() {
  const canvas = document.querySelector('#hero-3d-canvas');
  if (!canvas) return;

  const parent = canvas.parentElement;
  
  // Create Scene
  const scene = new THREE.Scene();

  // Setup Camera
  const camera = new THREE.PerspectiveCamera(45, parent.clientWidth / parent.clientHeight, 0.1, 100);
  camera.position.z = 10;

  // Setup Renderer
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: true
  });
  renderer.setSize(parent.clientWidth, parent.clientHeight, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // Create Double-layered Particle Torus Knot
  
  // Layer 1 - Cyan particles
  const geom1 = new THREE.TorusKnotGeometry(2.2, 0.65, 180, 16);
  const count1 = geom1.attributes.position.count;
  const colors1 = new Float32Array(count1 * 3);
  for (let i = 0; i < count1; i++) {
    // Custom gradient from cyan to light violet
    const pct = i / count1;
    colors1[i * 3] = 0.22 + pct * 0.3;     // R
    colors1[i * 3 + 1] = 0.74 - pct * 0.2; // G
    colors1[i * 3 + 2] = 0.97;             // B
  }
  geom1.setAttribute('color', new THREE.BufferAttribute(colors1, 3));
  
  const mat1 = new THREE.PointsMaterial({
    size: 0.05,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const points1 = new THREE.Points(geom1, mat1);

  // Layer 2 - Violet particles
  const geom2 = new THREE.TorusKnotGeometry(2.2, 0.67, 140, 12);
  const count2 = geom2.attributes.position.count;
  const colors2 = new Float32Array(count2 * 3);
  for (let i = 0; i < count2; i++) {
    // Gradient from deep violet to magenta
    const pct = i / count2;
    colors2[i * 3] = 0.66 + pct * 0.2;     // R
    colors2[i * 3 + 1] = 0.33;             // G
    colors2[i * 3 + 2] = 0.98 - pct * 0.1; // B
  }
  geom2.setAttribute('color', new THREE.BufferAttribute(colors2, 3));
  
  const mat2 = new THREE.PointsMaterial({
    size: 0.04,
    vertexColors: true,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const points2 = new THREE.Points(geom2, mat2);
  points2.rotation.y = Math.PI / 4; // offset angle

  // Group to contain both layers
  const group = new THREE.Group();
  group.add(points1);
  group.add(points2);
  scene.add(group);

  // Mouse Tracking Interpolation variables
  let mouseX = 0;
  let mouseY = 0;
  let targetX = 0;
  let targetY = 0;
  
  const windowHalfX = window.innerWidth / 2;
  const windowHalfY = window.innerHeight / 2;

  // Track mouse coordinates
  document.addEventListener('mousemove', (e) => {
    targetX = (e.clientX - windowHalfX) * 0.0012;
    targetY = (e.clientY - windowHalfY) * 0.0012;
  });

  // Track touch for mobile responsive interaction
  document.addEventListener('touchmove', (e) => {
    if (e.touches.length > 0) {
      targetX = (e.touches[0].clientX - windowHalfX) * 0.0015;
      targetY = (e.touches[0].clientY - windowHalfY) * 0.0015;
    }
  }, { passive: true });

  const clock = new THREE.Clock();

  // Animation Loop
  const tick = () => {
    const elapsedTime = clock.getElapsedTime();

    // Damping / Spring easing
    mouseX += (targetX - mouseX) * 0.05;
    mouseY += (targetY - mouseY) * 0.05;

    // Apply slow auto rotation + mouse movement offset
    const autoRotX = elapsedTime * 0.08;
    const autoRotY = elapsedTime * 0.12;

    group.rotation.x = autoRotX + mouseY;
    group.rotation.y = autoRotY + mouseX;

    // Gentle pulse scale animation
    const scale = 1.0 + Math.sin(elapsedTime * 1.5) * 0.03;
    group.scale.set(scale, scale, scale);

    renderer.render(scene, camera);
    window.requestAnimationFrame(tick);
  };

  tick();

  // Handle Resize
  window.addEventListener('resize', () => {
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  });
}

/**
 * 3D Physical Card Tilt on Hover
 */
function initTilt() {
  const cards = document.querySelectorAll('.tilt-card');
  const maxTilt = 10; // degrees

  cards.forEach(card => {
    // Inject a shine overlay dynamically if not present
    if (!card.querySelector('.card-shine')) {
      const shine = document.createElement('div');
      shine.classList.add('card-shine');
      card.appendChild(shine);
    }

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      // Normalized coordinates (-1 to 1)
      const percentX = (x - centerX) / centerX;
      const percentY = (y - centerY) / centerY;

      // Rotations (X tilts on vertical mouse offset, Y tilts on horizontal mouse offset)
      const rotateX = -percentY * maxTilt;
      const rotateY = percentX * maxTilt;

      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.03, 1.03, 1.03)`;

      // Dynamic radial glow (shine) following pointer
      const shine = card.querySelector('.card-shine');
      if (shine) {
        const shineX = (x / rect.width) * 100;
        const shineY = (y / rect.height) * 100;
        shine.style.background = `radial-gradient(circle at ${shineX}% ${shineY}%, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0) 65%)`;
      }
    });

    card.addEventListener('mouseenter', () => {
      // Clear transitions during mousemove for direct responsive feeling
      card.style.transition = 'none';
    });

    card.addEventListener('mouseleave', () => {
      // Restore smooth ease-back transitions on leave
      card.style.transition = 'transform 0.5s cubic-bezier(0.25, 0.8, 0.25, 1)';
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      
      const shine = card.querySelector('.card-shine');
      if (shine) {
        shine.style.background = 'transparent';
      }
    });
  });
}

/**
 * Scroll Reveal Effects using Intersection Observer
 */
function initScrollReveal() {
  const reveals = document.querySelectorAll('.reveal');
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        // Stop tracking once animated to avoid flashing on scrolling up/down
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.15,
    rootMargin: '0px 0px -40px 0px'
  });

  reveals.forEach(el => observer.observe(el));
}

/**
 * Navigation Menu and Scroll Indicator Logic
 */
function initNavigation() {
  const header = document.querySelector('header');
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');
  const navItems = document.querySelectorAll('.nav-links a');
  const scrollIndicator = document.querySelector('.scroll-progress');

  // Sticky header on scroll
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    // Scroll progress line
    const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (winScroll / height) * 100;
    if (scrollIndicator) {
      scrollIndicator.style.width = scrolled + '%';
    }
  });

  // Toggle burger menu
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      navToggle.classList.toggle('active');
      navLinks.classList.toggle('active');
    });

    // Close menu when a link is clicked
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        navToggle.classList.remove('active');
        navLinks.classList.remove('active');
      });
    });
  }

  // Smooth scroll offset adjustment for sticky navbar
  navItems.forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if (targetId.startsWith('#')) {
        e.preventDefault();
        const targetElement = document.querySelector(targetId);
        if (targetElement) {
          const headerOffset = header.offsetHeight;
          const elementPosition = targetElement.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset - 15;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
        }
      }
    });
  });
}

/**
 * Contact Form Interaction and Success States
 */
function initContactForm() {
  const form = document.querySelector('.contact-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    // Simulate successful submit state
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending...';
    
    setTimeout(() => {
      submitBtn.classList.add('success');
      submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Message Sent!';
      form.reset();
      
      // Restore back after brief delay
      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.classList.remove('success');
        submitBtn.innerHTML = originalText;
      }, 3000);
    }, 1500);
  });
}
