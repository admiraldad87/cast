import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";

export default function Main() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="container mx-auto px-4 py-8"
    >
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Welcome to Creek</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Your content and dashboard will appear here after signing in.</p>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
