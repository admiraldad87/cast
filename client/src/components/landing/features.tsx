import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VideoIcon, UsersIcon, LineChartIcon } from "lucide-react";

const features = [
  {
    title: "Content Creation",
    description: "Powerful tools to create and edit high-quality content",
    icon: VideoIcon,
  },
  {
    title: "Community Building",
    description: "Connect with your audience and grow your community",
    icon: UsersIcon,
  },
  {
    title: "Analytics",
    description: "Deep insights into your content performance and audience",
    icon: LineChartIcon,
  },
];

export default function Features() {
  return (
    <section className="bg-muted/50 py-24">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl font-bold">Everything You Need</h2>
          <p className="mt-4 text-muted-foreground">
            Comprehensive tools and features to help you succeed
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              viewport={{ once: true }}
            >
              <Card>
                <CardHeader>
                  <feature.icon className="h-12 w-12 text-primary" />
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
