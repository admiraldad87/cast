import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { BarChart3, Users, Globe, Zap } from "lucide-react";

const features = [
  {
    name: "Advanced Analytics",
    description: "Get detailed insights into your stream performance and audience engagement.",
    icon: BarChart3,
  },
  {
    name: "Community Management",
    description: "Effectively manage and grow your streaming community.",
    icon: Users,
  },
  {
    name: "Global Reach",
    description: "Expand your audience across different platforms and regions.",
    icon: Globe,
  },
  {
    name: "Real-time Updates",
    description: "Stay on top of your stream with instant notifications and alerts.",
    icon: Zap,
  },
];

export default function Features() {
  return (
    <section className="py-20 bg-muted/50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold sm:text-4xl mb-4">
            Powerful Features for Streamers
          </h2>
          <p className="text-lg text-muted-foreground">
            Everything you need to take your stream to the next level
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Card className="h-full">
                <CardContent className="p-6">
                  <feature.icon className="h-10 w-10 text-primary mb-4" />
                  <h3 className="text-lg font-semibold mb-2">{feature.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
