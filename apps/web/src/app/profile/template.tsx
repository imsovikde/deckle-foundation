/**
 * Profile is a destination in the same bottom bar as the `/app` screens but
 * sits outside that route segment, so it needs its own template to get the same
 * arrival. Without this, switching to Profile was the one navigation with no
 * transition at all.
 */
export { default } from "@/components/PageTransition";
