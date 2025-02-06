import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";

const benefits = [
  "Increase viewer engagement",
  "Grow your community faster",
  "Monetize your content effectively",
  "Save time with automation",
  "Get actionable insights",
  "24/7 dedicated support",
];

export default function Benefits() {
  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold sm:text-4xl mb-4">
            Why Choose CreekCaster?
          </h2>
          <p className="text-lg text-muted-foreground mb-12">
            Join thousands of successful streamers who trust CreekCaster
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
            {benefits.map((benefit, index) => (
              <motion.div
                key={benefit}
                className="flex items-center gap-3"
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0" />
                <span className="text-foreground">{benefit}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
