// Animated particle background - gaming aesthetic
class ParticleBackground {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.style.position = 'fixed';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.zIndex = '0';  // Changed from -2 to 0
    this.canvas.style.pointerEvents = 'none';
    this.canvas.style.mixBlendMode = 'screen';  // Blend mode for visibility
    document.body.prepend(this.canvas);
    
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.connections = [];
    this.mouse = { x: null, y: null, radius: 180 };
    
    this.colors = [
      'rgba(255, 107, 107, 0.8)',  // red - increased opacity
      'rgba(78, 205, 196, 0.8)',   // cyan
      'rgba(255, 230, 109, 0.9)',  // yellow - brightest
      'rgba(167, 139, 250, 0.8)'   // purple
    ];
    
    this.resize();
    this.init();
    this.animate();
    
    window.addEventListener('resize', () => this.resize());
    
    document.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });
    
    document.addEventListener('mouseleave', () => {
      this.mouse.x = null;
      this.mouse.y = null;
    });
  }
  
  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }
  
  init() {
    this.particles = [];
    // More particles for better visibility
    const numberOfParticles = Math.floor((this.canvas.width * this.canvas.height) / 12000);
    
    for (let i = 0; i < numberOfParticles; i++) {
      const size = Math.random() * 4 + 2;  // Larger particles
      const x = Math.random() * this.canvas.width;
      const y = Math.random() * this.canvas.height;
      const speedX = (Math.random() - 0.5) * 0.8;  // Faster movement
      const speedY = (Math.random() - 0.5) * 0.8;
      const color = this.colors[Math.floor(Math.random() * this.colors.length)];
      
      this.particles.push({ x, y, size, speedX, speedY, color });
    }
  }
  
  animate() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    const scrollY = window.scrollY || window.pageYOffset;
    
    // Update and draw particles
    this.particles.forEach((particle, index) => {
      // Move particle
      particle.x += particle.speedX;
      particle.y += particle.speedY;
      
      // Wrap around edges
      if (particle.x > this.canvas.width) particle.x = 0;
      if (particle.x < 0) particle.x = this.canvas.width;
      if (particle.y > this.canvas.height) particle.y = 0;
      if (particle.y < 0) particle.y = this.canvas.height;
      
      // Mouse interaction
      if (this.mouse.x !== null && this.mouse.y !== null) {
        const dx = this.mouse.x - particle.x;
        const dy = this.mouse.y - particle.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < this.mouse.radius) {
          const force = (this.mouse.radius - distance) / this.mouse.radius;
          const angle = Math.atan2(dy, dx);
          particle.x -= Math.cos(angle) * force * 4;
          particle.y -= Math.sin(angle) * force * 4;
        }
      }
      
      // Draw particle with glow
      this.ctx.shadowBlur = 15;
      this.ctx.shadowColor = particle.color;
      this.ctx.beginPath();
      this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      this.ctx.fillStyle = particle.color;
      this.ctx.fill();
      this.ctx.shadowBlur = 0;
      
      // Draw connections (brighter)
      for (let j = index + 1; j < this.particles.length; j++) {
        const dx = particle.x - this.particles[j].x;
        const dy = particle.y - this.particles[j].y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 150) {
          const opacity = (1 - distance / 150) * 0.5;  // Increased opacity
          this.ctx.beginPath();
          this.ctx.strokeStyle = `rgba(255, 217, 61, ${opacity})`;
          this.ctx.lineWidth = 1;
          this.ctx.moveTo(particle.x, particle.y);
          this.ctx.lineTo(this.particles[j].x, this.particles[j].y);
          this.ctx.stroke();
        }
      }
    });
    
    requestAnimationFrame(() => this.animate());
  }
}

// Initialize only if user hasn't set reduced motion preference
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  window.addEventListener('DOMContentLoaded', () => {
    new ParticleBackground();
  });
}
