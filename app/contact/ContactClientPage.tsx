"use client"

import type React from "react"

import { useState } from "react"
import { motion } from "framer-motion"
import Header from "@/components/header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Mail, Phone, MapPin, Clock, Send, AlertCircle, CheckCircle2 } from "lucide-react"
import Link from "next/link"

export default function ContactClientPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    // Clear error when user types
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = "Name is required"
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required"
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Email is invalid"
    }

    if (!formData.subject.trim()) {
      newErrors.subject = "Subject is required"
    }

    if (!formData.message.trim()) {
      newErrors.message = "Message is required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) return

    setIsSubmitting(true)

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500))

    setIsSubmitting(false)
    setIsSubmitted(true)
    setFormData({
      name: "",
      email: "",
      subject: "",
      message: "",
    })

    // Reset submission status after 5 seconds
    setTimeout(() => {
      setIsSubmitted(false)
    }, 5000)
  }

  return (
    <div className="min-h-screen bg-white">
      <Header isLoggedIn={false} />

      {/* Hero Section */}
      <section className="relative py-24 overflow-hidden bg-gradient-to-br from-[#3e3446] via-[#5f4c70] to-[#7d6490]">
        <div className="absolute inset-0">
          <div className="absolute top-16 right-16 w-40 h-40 bg-[#cdb4e0]/20 rounded-full blur-2xl animate-pulse"></div>
          <div className="absolute bottom-16 left-16 w-32 h-32 bg-[#9b7cb0]/20 rounded-full blur-2xl animate-pulse delay-700"></div>
          <div className="absolute top-1/3 left-1/2 w-28 h-28 bg-[#b68fd0]/20 rounded-full blur-2xl animate-pulse delay-300"></div>
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto"
          >
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6">Contact Us</h1>
            <p className="text-xl text-white/90 mb-8">
              Have questions, feedback, or just want to say hello? We'd love to hear from you!
            </p>
          </motion.div>
        </div>
      </section>

      {/* Contact Form Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-12">
            {/* Contact Information */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">Get in Touch</h2>
              <p className="text-lg text-gray-700 mb-8">
                We're here to help and answer any questions you might have. We look forward to hearing from you!
              </p>

              <div className="space-y-6">
                <div className="flex items-start group hover:bg-white rounded-2xl p-2 transition-all duration-300">
                  <div className="bg-gradient-to-br from-[#f8f5fb] to-[#e3d9f0] p-4 rounded-2xl mr-4 group-hover:bg-gradient-to-br group-hover:from-[#cdb4e0] group-hover:to-[#b68fd0] transition-all duration-300">
                    <Mail className="h-6 w-6 text-[#9b7cb0] group-hover:text-white transition-all duration-300" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 group-hover:text-[#3e3446] transition-all duration-300">
                      Email
                    </h3>
                    <p className="text-gray-700 group-hover:text-gray-500 transition-all duration-300">
                      support@hangoholics.com
                    </p>
                    <p className="text-gray-500 text-sm mt-1 group-hover:text-gray-400 transition-all duration-300">
                      We'll respond within 24 hours
                    </p>
                  </div>
                </div>

                <div className="flex items-start group hover:bg-white rounded-2xl p-2 transition-all duration-300">
                  <div className="bg-gradient-to-br from-[#f8f5fb] to-[#e3d9f0] p-4 rounded-2xl mr-4 group-hover:bg-gradient-to-br group-hover:from-[#cdb4e0] group-hover:to-[#b68fd0] transition-all duration-300">
                    <Phone className="h-6 w-6 text-[#9b7cb0] group-hover:text-white transition-all duration-300" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 group-hover:text-[#3e3446] transition-all duration-300">
                      Phone
                    </h3>
                    <p className="text-gray-700 group-hover:text-gray-500 transition-all duration-300">
                      (123) 456-7890
                    </p>
                    <p className="text-gray-500 text-sm mt-1 group-hover:text-gray-400 transition-all duration-300">
                      Monday to Friday, 9am to 6pm EST
                    </p>
                  </div>
                </div>

                <div className="flex items-start group hover:bg-white rounded-2xl p-2 transition-all duration-300">
                  <div className="bg-gradient-to-br from-[#f8f5fb] to-[#e3d9f0] p-4 rounded-2xl mr-4 group-hover:bg-gradient-to-br group-hover:from-[#cdb4e0] group-hover:to-[#b68fd0] transition-all duration-300">
                    <MapPin className="h-6 w-6 text-[#9b7cb0] group-hover:text-white transition-all duration-300" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 group-hover:text-[#3e3446] transition-all duration-300">
                      Office
                    </h3>
                    <p className="text-gray-700 group-hover:text-gray-500 transition-all duration-300">
                      123 Social Street, Suite 101
                    </p>
                    <p className="text-gray-700 group-hover:text-gray-500 transition-all duration-300">
                      San Francisco, CA 94103
                    </p>
                  </div>
                </div>

                <div className="flex items-start group hover:bg-white rounded-2xl p-2 transition-all duration-300">
                  <div className="bg-gradient-to-br from-[#f8f5fb] to-[#e3d9f0] p-4 rounded-2xl mr-4 group-hover:bg-gradient-to-br group-hover:from-[#cdb4e0] group-hover:to-[#b68fd0] transition-all duration-300">
                    <Clock className="h-6 w-6 text-[#9b7cb0] group-hover:text-white transition-all duration-300" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 group-hover:text-[#3e3446] transition-all duration-300">
                      Business Hours
                    </h3>
                    <p className="text-gray-700 group-hover:text-gray-500 transition-all duration-300">
                      Monday - Friday: 9am - 6pm EST
                    </p>
                    <p className="text-gray-700 group-hover:text-gray-500 transition-all duration-300">
                      Saturday: 10am - 4pm EST
                    </p>
                    <p className="text-gray-700 group-hover:text-gray-500 transition-all duration-300">
                      Sunday: Closed
                    </p>
                  </div>
                </div>
              </div>

              {/* Map Placeholder */}
              <div className="mt-10 bg-gray-100 rounded-lg h-64 flex items-center justify-center">
                <p className="text-gray-500">Map will be displayed here</p>
              </div>
            </motion.div>

            {/* Contact Form */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <div className="bg-gradient-to-br from-white to-[#f8f5fb] rounded-2xl shadow-2xl p-8 border border-[#e3d9f0] relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-[#cdb4e0]/20 to-transparent rounded-bl-full"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-[#9b7cb0]/20 to-transparent rounded-tr-full"></div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Send Us a Message</h2>

                {isSubmitted ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-200 rounded-2xl p-8 text-center relative overflow-hidden"
                  >
                    <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">Message Sent!</h3>
                    <p className="text-gray-700">
                      Thank you for reaching out. We'll get back to you as soon as possible.
                    </p>
                  </motion.div>
                ) : (
                  <form onSubmit={handleSubmit}>
                    <div className="space-y-4">
                      <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                          Your Name
                        </label>
                        <Input
                          id="name"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          className={`w-full bg-white/80 backdrop-blur-sm border-2 transition-all duration-300 ${errors.name ? "border-red-300 focus:ring-red-500" : "border-[#e3d9f0] focus:border-[#9b7cb0] focus:ring-[#9b7cb0]/20"}`}
                          placeholder="John Doe"
                        />
                        {errors.name && (
                          <p className="mt-1 text-sm text-red-600 flex items-center">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            {errors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                          Email Address
                        </label>
                        <Input
                          id="email"
                          name="email"
                          type="email"
                          value={formData.email}
                          onChange={handleChange}
                          className={`w-full bg-white/80 backdrop-blur-sm border-2 transition-all duration-300 ${errors.email ? "border-red-300 focus:ring-red-500" : "border-[#e3d9f0] focus:border-[#9b7cb0] focus:ring-[#9b7cb0]/20"}`}
                          placeholder="john@example.com"
                        />
                        {errors.email && (
                          <p className="mt-1 text-sm text-red-600 flex items-center">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            {errors.email}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-1">
                          Subject
                        </label>
                        <Input
                          id="subject"
                          name="subject"
                          value={formData.subject}
                          onChange={handleChange}
                          className={`w-full bg-white/80 backdrop-blur-sm border-2 transition-all duration-300 ${errors.subject ? "border-red-300 focus:ring-red-500" : "border-[#e3d9f0] focus:border-[#9b7cb0] focus:ring-[#9b7cb0]/20"}`}
                          placeholder="How can we help you?"
                        />
                        {errors.subject && (
                          <p className="mt-1 text-sm text-red-600 flex items-center">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            {errors.subject}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                          Message
                        </label>
                        <Textarea
                          id="message"
                          name="message"
                          value={formData.message}
                          onChange={handleChange}
                          className={`w-full min-h-[150px] bg-white/80 backdrop-blur-sm border-2 transition-all duration-300 ${errors.message ? "border-red-300 focus:ring-red-500" : "border-[#e3d9f0] focus:border-[#9b7cb0] focus:ring-[#9b7cb0]/20"}`}
                          placeholder="Tell us how we can help you..."
                        />
                        {errors.message && (
                          <p className="mt-1 text-sm text-red-600 flex items-center">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            {errors.message}
                          </p>
                        )}
                      </div>

                      <Button
                        type="submit"
                        className="w-full bg-[#9b7cb0] hover:bg-[#8a6d9e] text-white"
                        size="lg"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? (
                          <span className="flex items-center">
                            <svg
                              className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              ></circle>
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                              ></path>
                            </svg>
                            Sending...
                          </span>
                        ) : (
                          <span className="flex items-center">
                            Send Message
                            <Send className="ml-2 h-4 w-4" />
                          </span>
                        )}
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-24 bg-gradient-to-b from-[#f8f5fb] to-white">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-sm font-semibold text-[#9b7cb0] uppercase tracking-wider">FAQ</span>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-2 mb-6">Frequently Asked Questions</h2>
            <p className="text-lg text-gray-700">
              Find answers to common questions about Hangoholics and our services.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {[
              {
                question: "How do I create an account?",
                answer:
                  "Creating an account is easy! Simply click on the 'Sign Up' button in the top right corner of our homepage, fill in your details, and you're ready to go.",
              },
              {
                question: "Is Hangoholics free to use?",
                answer:
                  "Yes, Hangoholics is completely free for basic use. We also offer premium features for power users who want additional capabilities.",
              },
              {
                question: "How do I create a plan?",
                answer:
                  "Once you're logged in, click on the 'Add a Plan' button in the dashboard. Fill in the details of your event, set the location and time, and publish it to make it visible to others.",
              },
              {
                question: "Can I invite specific people to my plans?",
                answer:
                  "When creating or editing a plan, you can choose to make it public or private. For private plans, you can invite specific users by their username or email.",
              },
              {
                question: "How do I report inappropriate content?",
                answer:
                  "We take community safety seriously. If you see inappropriate content, click the 'Report' button on the plan or user profile, select the reason for reporting, and our team will review it promptly.",
              },
              {
                question: "Can I delete my account?",
                answer:
                  "Yes, you can delete your account at any time. Go to your account settings, scroll to the bottom, and click on 'Delete Account'. Please note that this action is irreversible.",
              },
            ].map((faq, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="bg-gradient-to-br from-white to-[#f8f5fb] p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-[#e3d9f0] hover:border-[#cdb4e0] group"
              >
                <h3 className="text-xl font-bold text-gray-900 mb-3">{faq.question}</h3>
                <p className="text-gray-700">{faq.answer}</p>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-12">
            <p className="text-gray-700 mb-4">Still have questions?</p>
            <Button className="bg-[#9b7cb0] hover:bg-[#8a6d9e] text-white">Contact Support</Button>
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
