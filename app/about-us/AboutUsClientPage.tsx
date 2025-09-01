"use client"

import { motion } from "framer-motion"
import Header from "@/components/header"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Users, Globe, Heart, Zap, MessageSquare, Calendar } from "lucide-react"

export default function AboutUsClientPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header isLoggedIn={false} />

      {/* Hero Section */}
      <section className="relative py-24 overflow-hidden bg-gradient-to-br from-[#3e3446] via-[#5f4c70] to-[#7d6490]">
        <div className="absolute inset-0">
          <div className="absolute top-20 left-10 w-32 h-32 bg-[#cdb4e0]/20 rounded-full blur-xl animate-pulse"></div>
          <div className="absolute bottom-20 right-10 w-40 h-40 bg-[#9b7cb0]/20 rounded-full blur-xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/3 w-24 h-24 bg-[#b68fd0]/20 rounded-full blur-xl animate-pulse delay-500"></div>
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto"
          >
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6">About Hangoholics</h1>
            <p className="text-xl text-white/90 mb-8">
              We're on a mission to make social planning effortless and bring people together in meaningful ways.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button className="bg-white text-[#9b7cb0] hover:bg-white/90" size="lg">
                Join Our Community
              </Button>
              <Button variant="outline" className="border-white text-white hover:bg-white/10" size="lg">
                Learn More
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Our Story Section */}
      <section className="py-24 bg-gradient-to-b from-white to-[#f8f5fb]">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="grid md:grid-cols-2 gap-12 items-center"
          >
            <div>
              <span className="text-sm font-semibold text-[#9b7cb0] uppercase tracking-wider">Our Story</span>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-2 mb-6">How Hangoholics Began</h2>
              <p className="text-lg text-gray-700 mb-6">
                Hangoholics was born from a simple observation: planning social gatherings was often more stressful than
                it should be. In 2022, our founders experienced firsthand the challenges of coordinating meetups in a
                busy urban environment.
              </p>
              <p className="text-lg text-gray-700 mb-6">
                What started as a simple tool for friends quickly evolved into a comprehensive platform designed to
                remove the friction from social planning and help people connect more easily.
              </p>
              <p className="text-lg text-gray-700">
                Today, Hangoholics helps thousands of users create, discover, and join social plans in their
                communities, fostering real-world connections in an increasingly digital world.
              </p>
            </div>
            <div className="relative">
              <div className="absolute -top-6 -left-6 w-24 h-24 bg-[#f0e6f5] rounded-full opacity-50"></div>
              <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-[#f0e6f5] rounded-full opacity-50"></div>
              <motion.div
                whileHover={{ scale: 1.02 }}
                transition={{ duration: 0.3 }}
                className="relative z-10 rounded-2xl overflow-hidden shadow-xl"
              >
                <img src="/social-gathering-hero.png" alt="Friends gathering" className="w-full h-auto" />
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Our Values Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-sm font-semibold text-[#9b7cb0] uppercase tracking-wider">Our Values</span>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-2 mb-6">What Drives Us</h2>
            <p className="text-lg text-gray-700">
              At Hangoholics, our values guide everything we do. They shape our product decisions, our company culture,
              and our vision for the future.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: <Users className="h-8 w-8 text-[#9b7cb0]" />,
                title: "Community First",
                description:
                  "We believe in the power of human connection and design our platform to foster genuine relationships.",
              },
              {
                icon: <Globe className="h-8 w-8 text-[#9b7cb0]" />,
                title: "Inclusivity",
                description:
                  "We're committed to creating a platform where everyone feels welcome, valued, and represented.",
              },
              {
                icon: <Heart className="h-8 w-8 text-[#9b7cb0]" />,
                title: "Authenticity",
                description: "We encourage real connections and meaningful interactions over superficial networking.",
              },
              {
                icon: <Zap className="h-8 w-8 text-[#9b7cb0]" />,
                title: "Innovation",
                description:
                  "We continuously evolve our platform to better serve our users' needs and enhance their experience.",
              },
              {
                icon: <MessageSquare className="h-8 w-8 text-[#9b7cb0]" />,
                title: "Open Communication",
                description: "We value transparency and open dialogue with our community and within our team.",
              },
              {
                icon: <Calendar className="h-8 w-8 text-[#9b7cb0]" />,
                title: "Reliability",
                description:
                  "We're committed to building a dependable platform that our users can count on for their social planning needs.",
              },
            ].map((value, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-[#e3d9f0] hover:border-[#cdb4e0] group"
              >
                <div className="mb-4">{value.icon}</div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{value.title}</h3>
                <p className="text-gray-700">{value.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-sm font-semibold text-[#9b7cb0] uppercase tracking-wider">Our Team</span>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-2 mb-6">
              Meet the People Behind Hangoholics
            </h2>
            <p className="text-lg text-gray-700">
              Our diverse team brings together expertise in technology, design, and community building to create the
              best possible experience for our users.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                name: "Alex Johnson",
                role: "Founder & CEO",
                image: "/professional-headshot.png",
                quote: "I believe technology should bring people together, not keep them apart.",
              },
              {
                name: "Sarah Chen",
                role: "Chief Product Officer",
                image: "/professional-woman-headshot.png",
                quote: "Great products solve real problems in people's lives.",
              },
              {
                name: "Michael Rodriguez",
                role: "Head of Engineering",
                image: "/professional-man-headshot.png",
                quote: "Building reliable, scalable systems that people love to use is my passion.",
              },
              {
                name: "Priya Patel",
                role: "Head of Design",
                image: "/young-woman-portrait.png",
                quote: "Design should be intuitive, accessible, and delightful.",
              },
              {
                name: "David Kim",
                role: "Community Manager",
                image: "/young-man-portrait.png",
                quote: "Communities thrive when members feel heard, valued, and connected.",
              },
              {
                name: "Emma Wilson",
                role: "Marketing Director",
                image: "/professional-woman-headshot.png",
                quote: "The best marketing tells authentic stories that resonate with people.",
              },
            ].map((member, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                viewport={{ once: true }}
                whileHover={{ y: -5 }}
                className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all"
              >
                <div className="relative overflow-hidden group">
                  <img
                    src={member.image || "/placeholder.svg"}
                    alt={member.name}
                    className="w-full h-64 object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#3e3446]/90 via-[#5f4c70]/80 to-transparent flex items-end justify-center opacity-0 group-hover:opacity-100 transition-all duration-500">
                    <div className="text-center p-6 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                      <p className="text-white text-sm italic leading-relaxed">"{member.quote}"</p>
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold text-gray-900">{member.name}</h3>
                  <p className="text-[#9b7cb0]">{member.role}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 bg-gradient-to-r from-[#f8f5fb] via-[#e3d9f0] to-[#f8f5fb]">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { number: "10K+", label: "Active Users" },
              { number: "50K+", label: "Plans Created" },
              { number: "100+", label: "Cities" },
              { number: "4.8", label: "Average Rating" },
            ].map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="text-center"
              >
                <p className="text-4xl md:text-5xl font-bold text-[#9b7cb0] mb-2">{stat.number}</p>
                <p className="text-gray-700 font-medium">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-sm font-semibold text-[#9b7cb0] uppercase tracking-wider">Testimonials</span>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-2 mb-6">What Our Users Say</h2>
            <p className="text-lg text-gray-700">
              Don't just take our word for it. Here's what people in our community have to say about their experience
              with Hangoholics.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                quote:
                  "Hangoholics has completely changed how I plan get-togethers with friends. It's so much easier now!",
                name: "Jamie L.",
                location: "New York, NY",
              },
              {
                quote:
                  "I've met some amazing people through events I found on this platform. The community is welcoming and diverse.",
                name: "Carlos M.",
                location: "Austin, TX",
              },
              {
                quote:
                  "As someone who moved to a new city, Hangoholics helped me find my tribe and make meaningful connections.",
                name: "Aisha K.",
                location: "Seattle, WA",
              },
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="bg-gradient-to-br from-white to-[#f8f5fb] p-8 rounded-2xl relative shadow-lg hover:shadow-xl transition-all duration-300 border border-[#e3d9f0]"
              >
                <div className="absolute top-4 left-4 text-6xl text-[#9b7cb0]/20">"</div>
                <p className="text-gray-700 mb-6 relative z-10">{testimonial.quote}</p>
                <div>
                  <p className="font-bold text-gray-900">{testimonial.name}</p>
                  <p className="text-sm text-gray-500">{testimonial.location}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-br from-[#3e3446] via-[#5f4c70] to-[#7d6490] text-white relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-10 right-20 w-64 h-64 bg-[#cdb4e0]/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 left-20 w-80 h-80 bg-[#9b7cb0]/10 rounded-full blur-3xl"></div>
        </div>
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">Ready to Join the Hangoholics Community?</h2>
            <p className="text-xl text-white/90 mb-8">
              Start planning your next gathering or discover exciting events happening around you.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button className="bg-white text-[#9b7cb0] hover:bg-white/90" size="lg">
                Sign Up Now
              </Button>
              <Button variant="outline" className="border-white text-white hover:bg-white/10" size="lg">
                Explore Plans <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-xl font-bold mb-4">Hangoholics</h3>
              <p className="text-gray-400">
                Making social planning effortless and bringing people together in meaningful ways.
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-4">Company</h4>
              <ul className="space-y-2">
                <li>
                  <Link href="/about-us" className="text-gray-400 hover:text-white transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/careers" className="text-gray-400 hover:text-white transition-colors">
                    Careers
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="text-gray-400 hover:text-white transition-colors">
                    Blog
                  </Link>
                </li>
                <li>
                  <Link href="/press" className="text-gray-400 hover:text-white transition-colors">
                    Press
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">Support</h4>
              <ul className="space-y-2">
                <li>
                  <Link href="/help" className="text-gray-400 hover:text-white transition-colors">
                    Help Center
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-gray-400 hover:text-white transition-colors">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="text-gray-400 hover:text-white transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms-of-use" className="text-gray-400 hover:text-white transition-colors">
                    Terms of Use
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">Connect</h4>
              <ul className="space-y-2">
                <li>
                  <a href="#" className="text-gray-400 hover:text-white transition-colors">
                    Twitter
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white transition-colors">
                    Instagram
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white transition-colors">
                    Facebook
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white transition-colors">
                    LinkedIn
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-12 pt-8 text-center text-gray-400">
            <p>&copy; {new Date().getFullYear()} Hangoholics. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
