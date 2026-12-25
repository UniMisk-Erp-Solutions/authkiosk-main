import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Leaf, TreeDeciduous } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { IdleTimerDisplay } from "@/components/IdleTimerDisplay";

const Welcome = () => {
  const navigate = useNavigate();
  const [userCount, setUserCount] = useState<number>(0);
  const [recentUsers, setRecentUsers] = useState<Array<{ name: string; oath_id: string }>>([]);

  useEffect(() => {
    // Fetch total user count
    const fetchUserCount = async () => {
      try {
        const { count, error } = await supabase
          .from("oath_certificates")
          .select("*", { count: "exact", head: true });

        if (error) throw error;
        
        // Round down to nearest 100 and add 100
        const roundedCount = count ? Math.floor(count / 100) * 100 + 100 : 100;
        setUserCount(roundedCount);
      } catch (error) {
        console.error("Error fetching user count:", error);
        setUserCount(100); // Default fallback
      }
    };

    // Fetch recent 5 users
    const fetchRecentUsers = async () => {
      try {
        const { data, error } = await supabase
          .from("oath_certificates")
          .select("name, oath_id")
          .order("created_at", { ascending: false })
          .limit(5);

        if (error) throw error;
        setRecentUsers(data || []);
      } catch (error) {
        console.error("Error fetching recent users:", error);
      }
    };

    fetchUserCount();
    fetchRecentUsers();

    // Set up real-time subscription for new users
    const subscription = supabase
      .channel("oath_certificates_changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "oath_certificates",
        },
        () => {
          fetchUserCount();
          fetchRecentUsers();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const plugin = Autoplay({
    delay: 2000,
    stopOnInteraction: false,
    stopOnMouseEnter: false,
    stopOnFocusIn: false,
  });

  const handleUserClick = (oathId: string) => {
    navigate(`/verify/${oathId}`);
  };

  // Duplicate users multiple times for seamless infinite scrolling
  const duplicatedUsers = recentUsers.length > 0 
    ? [...recentUsers, ...recentUsers, ...recentUsers]
    : [];

  return (
    <div className="min-h-screen gradient-nature flex flex-col items-center justify-center p-6 animate-fade-in">
      <IdleTimerDisplay showHomeButton={true} />
      <div className="max-w-2xl w-full text-center space-y-8">
        {/* User Counter */}
        <div className="mb-6 animate-fade-in">
          <div className="bg-gradient-to-r from-primary/20 to-accent/20 rounded-full px-6 py-3 inline-block border-2 border-primary/30 shadow-lg">
            <p className="text-xl md:text-2xl lg:text-3xl text-primary font-bold tracking-wide">
              <span className="text-accent">{userCount}+</span> users use this
            </p>
          </div>
        </div>

        {/* Logo/Icon */}
        <div className="flex justify-center gap-4 mb-8 animate-scale-in">
          <TreeDeciduous className="w-20 h-20 text-primary" strokeWidth={1.5} />
          <Leaf className="w-20 h-20 text-accent" strokeWidth={1.5} />
        </div>

        {/* Main Title */}
        <h1 className="text-5xl md:text-6xl font-bold text-primary leading-tight">
          Welcome to the
          <br />
          <span className="text-accent">Oath Experience</span>
        </h1>

        {/* Subtitle */}
        <p className="text-xl md:text-2xl text-muted-foreground max-w-lg mx-auto">
          Join us in pledging to protect and preserve our beautiful nature
        </p>

        {/* Start Button */}
        <Button
          onClick={() => navigate("/language")}
          className="btn-touch bg-gradient-forest text-white px-12 py-8 text-2xl mt-12 hover:opacity-90"
        >
          Start Your Journey
        </Button>

        {/* Recent Users Carousel */}
        {duplicatedUsers.length > 0 && (
          <div className="mt-8">
            <p className="text-sm text-muted-foreground mb-3">Recent participants:</p>
            <div className="bg-card/50 rounded-lg p-4 backdrop-blur-sm overflow-hidden">
              <Carousel
                opts={{
                  align: "start",
                  loop: true,
                  dragFree: true,
                  skipSnaps: false,
                }}
                plugins={[plugin]}
                className="w-full"
              >
                <CarouselContent className="-ml-2 md:-ml-4">
                  {duplicatedUsers.map((user, index) => (
                    <CarouselItem key={`${user.oath_id}-${index}`} className="pl-2 md:pl-4 basis-auto">
                      <div 
                        onClick={() => handleUserClick(user.oath_id)}
                        className="px-4 py-2 text-primary font-medium whitespace-nowrap cursor-pointer hover:text-accent hover:underline transition-all duration-200"
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleUserClick(user.oath_id);
                          }
                        }}
                      >
                        {user.name}
                      </div>
                    </CarouselItem>
                  ))}
                </CarouselContent>
              </Carousel>
            </div>
          </div>
        )}

        {/* Decorative Elements */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2 opacity-60">
          <Leaf className="w-6 h-6 text-accent animate-pulse" />
          <Leaf className="w-5 h-5 text-primary animate-pulse delay-200" />
          <Leaf className="w-6 h-6 text-secondary animate-pulse delay-400" />
        </div>
      </div>
    </div>
  );
};

export default Welcome;
