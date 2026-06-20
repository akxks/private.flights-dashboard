/**
 * Auth check for operator pages
 * Enhanced security - works with CSS class-based authentication system
 * Provides fallback and debugging support
 */

console.log('🔧 Auth-check.js loading...');

// Fallback authentication check for the new system
document.addEventListener('DOMContentLoaded', function() {
  console.log('🔍 Auth-check.js DOMContentLoaded - checking authentication state...');
  
  // Check current authentication state
  const hasToken = localStorage.getItem('token');
  const hasAuthClass = document.documentElement.classList.contains('authenticated');
  const isAuthPage = window.location.pathname.includes('login') || window.location.pathname.includes('register');
  
  console.log('📊 Auth state:', {
    hasToken: !!hasToken,
    hasAuthClass: hasAuthClass,
    isAuthPage: isAuthPage,
    currentPath: window.location.pathname
  });
  
  // Apply auth class if needed
  if ((hasToken || isAuthPage) && !hasAuthClass) {
    console.log('🔧 Auth-check.js: applying authenticated class');
    document.documentElement.classList.add('authenticated');
  }
  
  // Double-check visibility after a short delay
  setTimeout(() => {
    const isVisible = document.documentElement.classList.contains('authenticated');
    console.log('👁️ Final visibility check:', isVisible);
    
    if (!isVisible && (hasToken || isAuthPage)) {
      console.log('🚨 Emergency fallback: forcing content visibility');
      document.documentElement.classList.add('authenticated');
      
      // If still not working, remove the hiding CSS entirely as last resort
      setTimeout(() => {
        if (!document.documentElement.classList.contains('authenticated')) {
          console.log('🆘 Ultimate fallback: forcing visibility');
          const style = document.createElement('style');
          style.textContent = `
            html.emergency-visible *, 
            html.emergency-visible { 
              display: revert !important; 
              visibility: revert !important; 
              opacity: revert !important; 
            }
          `;
          document.head.appendChild(style);
          document.documentElement.classList.add('emergency-visible');
        }
      }, 500);
    }
  }, 200);
});

// Also check immediately for pages that might not trigger DOMContentLoaded
(function() {
  console.log('🔍 Auth-check.js immediate check...');
  
  const hasToken = localStorage.getItem('token');
  const hasAuthClass = document.documentElement.classList.contains('authenticated');
  const isAuthPage = window.location.pathname.includes('login') || window.location.pathname.includes('register');
  
  if ((hasToken || isAuthPage) && !hasAuthClass) {
    console.log('🔧 Auth-check.js immediate: applying authenticated class');
    document.documentElement.classList.add('authenticated');
  }
})(); 