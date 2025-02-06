import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle } from "lucide-react";

const benefits = [
  "Monetize your content from day one",
  "Connect with like-minded creators",
  "Access to professional tools and resources",
  "24/7 creator support",
  "Custom branding options",
  "Analytics and insights"
];

export default function Benefits() {
  return (
    <section className="container mx-auto px-4 py-24">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl font-bold">Why Choose Creek?</h2>
          <p className="mt-4 text-muted-foreground">
            We provide everything you need to succeed as a content creator
          </p>
        </motion.div>

        <Card>
          <CardContent className="p-8">
            <div className="grid md:grid-cols-2 gap-6">
              {benefits.map((benefit, index) => (
                <motion.div
                  key={benefit}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="flex items-center gap-4"
                >
                  <CheckCircle className="h-6 w-6 text-primary" />
                  <span>{benefit}</span>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
