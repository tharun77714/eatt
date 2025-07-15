"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function IndividualSignUpPage() {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div className="h-screen w-screen flex flex-row overflow-hidden bg-[#f5f6fa]">
      {/* Left: Graphic or 3D Model */}
      <div className="h-screen w-1/2 flex items-center justify-center bg-gradient-to-br from-[#7b5cff] to-[#4e2fae]">
        {/* Replace with your own image or 3D model */}
        <img src="/gem-marker.svg" alt="Sign Up Graphic" className="w-2/3 max-w-md" />
      </div>
      {/* Right: Sign Up Form */}
      <div className="h-screen w-1/2 flex items-center justify-center">
        <Card className="bg-white shadow-xl w-full max-w-md p-8 rounded-lg">
          <CardHeader className="mb-4">
            <CardTitle className="text-3xl font-bold text-center">Sign Up</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-6">
              <div>
                <label className="block mb-2 font-medium">Email</label>
                <Input type="email" placeholder="Enter your email" required />
              </div>
              <div>
                <label className="block mb-2 font-medium">Password</label>
                <Input type="password" placeholder="Enter your password" required />
              </div>
              <Button type="submit" className="w-full text-lg py-3" disabled={isLoading}>
                {isLoading ? "Signing Up..." : "Sign Up"}
              </Button>
            </form>
            <div className="mt-6 text-center text-sm text-gray-500">
              Already have an account?{' '}
              <Link href="/auth/individual/signin" className="text-[#7b5cff] font-medium">Sign In</Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
"use client";

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { User, Mail, Lock, MapPin, Phone, ArrowRight, Loader2, EyeIcon, EyeOffIcon, ArrowLeft, Sparkles } from 'lucide-react';
import { AddressAutocompleteInput } from '@/components/common/address-autocomplete-input';
import { signUpIndividual } from '@/lib/actions/supabase-actions';
import { useLoadScript } from '@react-google-maps/api';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import supabase from "@/lib/supabaseClient";
import { motion } from 'framer-motion';
import { Jewelry3DModel } from '@/components/ui/jewelry-3d-model';
import { ParticleBackground } from '@/components/ui/particle-background';

const individualSignUpSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters."),
  email: z.string().email("Invalid email address.").optional(),
  password: z.string().min(8, "Password must be at least 8 characters.").optional(),
  confirmPassword: z.string().optional(),
  phoneNumber: z.string().min(10, "Phone number must be at least 10 digits.").regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format.").optional(),
  otp: z.string().min(6, "OTP must be 6 digits.").max(6, "OTP must be 6 digits.").optional(),
  defaultShippingAddressText: z.string().min(10, "Default shipping address is required."),
  defaultShippingAddressLat: z.number().optional(),
  defaultShippingAddressLng: z.number().optional(),
  profilePhoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format.").optional(),
}).refine(data => {
  if (data.email && data.password && data.confirmPassword) {
    return data.password === data.confirmPassword;
  }
  return true;
}, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type IndividualSignUpFormValues = z.infer<typeof individualSignUpSchema>;

export default function IndividualSignUpPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const [showPassword, setShowPassword] = useState(false);
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const libraries: ("places")[] = ['places'];

  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: googleMapsApiKey || "",
    libraries,
    preventGoogleFontsLoading: true,
  });

  const form = useForm<IndividualSignUpFormValues>({
    resolver: zodResolver(individualSignUpSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      phoneNumber: "",
      otp: "",
      defaultShippingAddressText: "",
      profilePhoneNumber: "",
    },
  });

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handlePlaceSelected = (placeDetails: { address: string; latitude: number; longitude: number } | null) => {
    if (placeDetails) {
      form.setValue('defaultShippingAddressText', placeDetails.address, { shouldValidate: true });
      form.setValue('defaultShippingAddressLat', placeDetails.latitude, { shouldValidate: true });
      form.setValue('defaultShippingAddressLng', placeDetails.longitude, { shouldValidate: true });
    }
  };

  async function onSubmit(data: IndividualSignUpFormValues) {
    setIsLoading(true);
    setError(null);

    console.log("Submitting form with data:", data);

    try {
      let result;
      if (authMethod === "email") {
        if (!data.email || !data.password || !data.confirmPassword) {
          throw new Error("Please fill in all email and password fields.");
        }
        if (data.password !== data.confirmPassword) {
          throw new Error("Passwords do not match.");
        }
        result = await signUpIndividual({
          fullName: data.fullName,
          email: data.email,
          password: data.password,
          defaultShippingAddressText: data.defaultShippingAddressText,
          defaultShippingAddressLat: data.defaultShippingAddressLat,
          defaultShippingAddressLng: data.defaultShippingAddressLng,
          profilePhoneNumber: data.profilePhoneNumber,
        });
      } else {
        if (!data.phoneNumber) {
          throw new Error("Please enter your phone number.");
        }

        if (!otpSent) {
          result = await signUpIndividual({
            fullName: data.fullName,
            phoneNumber: data.phoneNumber,
            defaultShippingAddressText: data.defaultShippingAddressText,
            defaultShippingAddressLat: data.defaultShippingAddressLat,
            defaultShippingAddressLng: data.defaultShippingAddressLng,
            profilePhoneNumber: data.phoneNumber,
          });
          console.log("Result after sending OTP:", result);

          if (!result.error && !result.data?.user) {
            setOtpSent(true);
            toast({
              title: "OTP Sent!",
              description: `A One-Time Password has been sent to ${data.phoneNumber}. Please enter it to verify.`, 
            });
            setIsLoading(false);
            return;
          }
        } else {
          if (!data.otp) {
            throw new Error("Please enter the OTP.");
          }
          result = await signUpIndividual({
            fullName: data.fullName,
            phoneNumber: data.phoneNumber,
            otp: data.otp,
            defaultShippingAddressText: data.defaultShippingAddressText,
            defaultShippingAddressLng: data.defaultShippingAddressLng,
            defaultShippingAddressLat: data.defaultShippingAddressLat,
            profilePhoneNumber: data.phoneNumber,
          });
          console.log("Result after verifying OTP:", result);
        }
      }

      if (result.error) {
        throw new Error(result.error.message);
      }
      if (result.data?.user) {
        toast({
          title: "Sign Up Successful!",
          description: "Welcome to Sparkle Studio! You are now signed in.",
        });
        router.push('/dashboard');
      }
    } catch (error: any) {
      toast({
        title: "Sign Up Failed",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  const isButtonDisabled = isLoading || 
                         (authMethod === "email" && (!form.watch("email") || !form.watch("password") || !form.watch("confirmPassword"))) || 
                         (authMethod === "phone" && !otpSent && !form.watch("phoneNumber")) || 
                         (authMethod === "phone" && otpSent && !form.watch("otp"));

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background to-secondary/30 relative overflow-hidden">
      {/* Animated Background */}
      <ParticleBackground />
      
      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-background/80 via-secondary/20 to-accent/10 pointer-events-none" />
      
      {/* 3D Jewelry Model */}
      <motion.div
        className="absolute right-8 top-1/2 transform -translate-y-1/2 w-80 h-80 hidden lg:block"
        initial={{ opacity: 0, x: 100, rotateY: 90 }}
        animate={{ opacity: 1, x: 0, rotateY: 0 }}
        transition={{ duration: 1, delay: 0.3 }}
      >
        <Jewelry3DModel type="necklace" className="w-full h-full" />
      </motion.div>

      {/* Back Button */}
      <motion.div
        className="absolute top-8 left-8 z-10"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
      >
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="flex items-center gap-2 hover:bg-white/10"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
      </motion.div>

      {/* Main Form Card */}
      <motion.div
        className="relative z-10 w-full max-w-2xl"
        initial={{ opacity: 0, y: 30, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        <Card className="shadow-2xl bg-card/80 backdrop-blur-xl border border-white/20">
          <CardHeader className="text-center">
            <motion.div
              className="mx-auto mb-4"
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              whileHover={{ 
                scale: 1.1,
                rotate: 5,
                transition: { duration: 0.3 }
              }}
            >
              <div className="p-3 bg-accent/20 rounded-full">
                <User className="h-12 w-12 text-accent" />
              </div>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <CardTitle className="font-headline text-3xl mb-2">
                Create Your Account
              </CardTitle>
              <CardDescription className="text-lg">
                Join Sparkle Studio to discover unique jewelry
              </CardDescription>
            </motion.div>
          </CardHeader>
          
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Auth Method Tabs */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.6 }}
                >
                  <Tabs value={authMethod} onValueChange={(value) => setAuthMethod(value as "email" | "phone")} className="w-full">
                    <TabsList className="grid w-full grid-cols-2 bg-white/10">
                      <TabsTrigger value="email" className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">
                        <Mail className="w-4 h-4 mr-2" />
                        Email
                      </TabsTrigger>
                      <TabsTrigger value="phone" className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">
                        <Phone className="w-4 h-4 mr-2" />
                        Phone
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                </motion.div>

                {/* Form Fields */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.8 }}
                  className="space-y-4"
                >
                  {/* Full Name */}
                  <FormField
                    control={form.control}
                    name="fullName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center">
                          <User className="mr-2 h-4 w-4" />
                          Full Name
                        </FormLabel>
                        <FormControl>
                          <motion.div
                            whileFocus={{ scale: 1.02 }}
                            transition={{ duration: 0.2 }}
                          >
                            <Input 
                              placeholder="Enter your full name" 
                              className="bg-white/10 border-white/20 focus:border-accent/50 focus:ring-accent/20"
                              {...field} 
                            />
                          </motion.div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Email/Phone Fields */}
                  <TabsContent value="email" className="space-y-4">
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center">
                            <Mail className="mr-2 h-4 w-4" />
                            Email
                          </FormLabel>
                          <FormControl>
                            <motion.div
                              whileFocus={{ scale: 1.02 }}
                              transition={{ duration: 0.2 }}
                            >
                              <Input 
                                type="email" 
                                placeholder="you@example.com" 
                                className="bg-white/10 border-white/20 focus:border-accent/50 focus:ring-accent/20"
                                {...field} 
                              />
                            </motion.div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center">
                            <Lock className="mr-2 h-4 w-4" />
                            Password
                          </FormLabel>
                          <div className="relative">
                            <FormControl>
                              <motion.div
                                whileFocus={{ scale: 1.02 }}
                                transition={{ duration: 0.2 }}
                              >
                                <Input 
                                  type={showPassword ? "text" : "password"} 
                                  placeholder="••••••••" 
                                  className="bg-white/10 border-white/20 focus:border-accent/50 focus:ring-accent/20"
                                  {...field} 
                                />
                              </motion.div>
                            </FormControl>
                            <motion.button 
                              type="button" 
                              onClick={togglePasswordVisibility} 
                              className="absolute inset-y-0 right-0 px-3 flex items-center text-sm leading-5"
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                            >
                              {showPassword ? 
                                <EyeOffIcon className="h-5 w-5 text-muted-foreground" /> : 
                                <EyeIcon className="h-5 w-5 text-muted-foreground" />
                              }
                            </motion.button>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center">
                            <Lock className="mr-2 h-4 w-4" />
                            Confirm Password
                          </FormLabel>
                          <FormControl>
                            <motion.div
                              whileFocus={{ scale: 1.02 }}
                              transition={{ duration: 0.2 }}
                            >
                              <Input 
                                type="password" 
                                placeholder="••••••••" 
                                className="bg-white/10 border-white/20 focus:border-accent/50 focus:ring-accent/20"
                                {...field} 
                              />
                            </motion.div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TabsContent>

                  <TabsContent value="phone" className="space-y-4">
                    <FormField
                      control={form.control}
                      name="phoneNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center">
                            <Phone className="mr-2 h-4 w-4" />
                            Phone Number
                          </FormLabel>
                          <FormControl>
                            <motion.div
                              whileFocus={{ scale: 1.02 }}
                              transition={{ duration: 0.2 }}
                            >
                              <Input 
                                placeholder="+1234567890" 
                                className="bg-white/10 border-white/20 focus:border-accent/50 focus:ring-accent/20"
                                {...field} 
                              />
                            </motion.div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {otpSent && (
                      <FormField
                        control={form.control}
                        name="otp"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center">
                              <Lock className="mr-2 h-4 w-4" />
                              OTP
                            </FormLabel>
                            <FormControl>
                              <motion.div
                                whileFocus={{ scale: 1.02 }}
                                transition={{ duration: 0.2 }}
                              >
                                <Input 
                                  placeholder="Enter 6-digit OTP" 
                                  className="bg-white/10 border-white/20 focus:border-accent/50 focus:ring-accent/20"
                                  {...field} 
                                />
                              </motion.div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </TabsContent>

                  {/* Address Field */}
                  <FormField
                    control={form.control}
                    name="defaultShippingAddressText"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center">
                          <MapPin className="mr-2 h-4 w-4" />
                          Default Shipping Address
                        </FormLabel>
                        <FormControl>
                          <motion.div
                            whileFocus={{ scale: 1.02 }}
                            transition={{ duration: 0.2 }}
                          >
                            {isLoaded ? (
                              <AddressAutocompleteInput
                                apiKey={googleMapsApiKey || ""}
                                onPlaceSelectedAction={handlePlaceSelected}
                                initialValue={field.value}
                                onInputChange={field.onChange}
                                className="bg-white/10 border-white/20 focus:border-accent/50 focus:ring-accent/20"
                                placeholder="Enter your address"
                              />
                            ) : (
                              <Input 
                                placeholder="Enter your address" 
                                className="bg-white/10 border-white/20 focus:border-accent/50 focus:ring-accent/20"
                                {...field} 
                              />
                            )}
                          </motion.div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>

                {/* Submit Button */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 1.0 }}
                >
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Button 
                      type="submit" 
                      className="w-full btn-accent-sparkle text-lg py-3 relative overflow-hidden" 
                      disabled={isButtonDisabled}
                      style={{ '--accent-foreground': 'hsl(var(--accent-foreground))', backgroundColor: 'hsl(var(--accent))' } as React.CSSProperties}
                      onClick={async (e) => {
                        if (authMethod === "phone" && !otpSent && form.watch("phoneNumber")) {
                          e.preventDefault();
                          setIsLoading(true);
                          setError(null);
                          
                          try {
                            const result = await signUpIndividual({
                              fullName: form.getValues("fullName"),
                              phoneNumber: form.getValues("phoneNumber"),
                              defaultShippingAddressText: form.getValues("defaultShippingAddressText"),
                              defaultShippingAddressLat: form.getValues("defaultShippingAddressLat"),
                              defaultShippingAddressLng: form.getValues("defaultShippingAddressLng"),
                              profilePhoneNumber: form.getValues("phoneNumber"),
                            });

                            if (result.error) {
                              throw new Error(result.error.message);
                            }
                            
                            setOtpSent(true);
                            toast({
                              title: "OTP Sent!",
                              description: `A One-Time Password has been sent to ${form.getValues("phoneNumber")}. Please enter it to verify.`, 
                            });
                          } catch (err: any) {
                            setError(err.message || "An unexpected error occurred.");
                            toast({
                              title: "Action Failed",
                              description: err.message || "An unexpected error occurred.",
                              variant: "destructive",
                              duration: 7000,
                            });
                          } finally {
                            setIsLoading(false);
                          }
                        } else {
                          form.handleSubmit(onSubmit)(e);
                        }
                      }}
                      style={{ '--accent-foreground': 'hsl(var(--accent-foreground))', backgroundColor: 'hsl(var(--accent))' } as React.CSSProperties}
                    >
                      {isLoading ? (
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      ) : (
                        <ArrowRight className="mr-2 h-5 w-5" />
                      )}
                      {authMethod === "phone" && !otpSent ? "SEND OTP" : "CREATE ACCOUNT"}
                    </Button>
                  </motion.div>
                </motion.div>
              </form>
            </Form>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 1.2 }}
              className="mt-6 text-center"
            >
              <p className="text-sm text-muted-foreground">
                Already have an account?{' '}
                <motion.span
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button variant="link" asChild className="p-0 text-accent" style={{ color: 'hsl(var(--accent))' }}>
                    <Link href="/auth/individual/signin">Sign In</Link>
                  </Button>
                </motion.span>
              </p>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
