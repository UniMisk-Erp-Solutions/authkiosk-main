import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export const useIdleTimer = (timeoutSeconds: number = 60) => {
  const navigate = useNavigate();
  const timeoutRef = useRef<NodeJS.Timeout>();
  const [secondsLeft, setSecondsLeft] = useState(timeoutSeconds);
  const intervalRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    const resetTimer = () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      
      setSecondsLeft(timeoutSeconds);
      
      // Update countdown every second
      intervalRef.current = setInterval(() => {
        setSecondsLeft(prev => {
          if (prev <= 1) {
            return timeoutSeconds;
          }
          return prev - 1;
        });
      }, 1000);
      
      timeoutRef.current = setTimeout(() => {
        navigate('/');
      }, timeoutSeconds * 1000);
    };

    // Events that indicate user activity
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    
    events.forEach(event => {
      document.addEventListener(event, resetTimer);
    });

    // Initialize timer
    resetTimer();

    // Cleanup
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      events.forEach(event => {
        document.removeEventListener(event, resetTimer);
      });
    };
  }, [navigate, timeoutSeconds]);

  return { secondsLeft };
};
