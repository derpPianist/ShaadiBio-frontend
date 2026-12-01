"use client";
import { useEffect, useState } from "react";
import CircularProgress from "@mui/material/CircularProgress";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardMedia from "@mui/material/CardMedia";
import CardActionArea from "@mui/material/CardActionArea";
import ControlPointSharpIcon from "@mui/icons-material/ControlPointSharp";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import { useAuth } from "../context/AuthContext";
import { useRouter } from "next/navigation";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import type { Profile } from "@/features/biodata/types";
import Link from "next/link";
import { useAppDispatch } from "@/store/hooks";
import { selectProfile } from "@/store/profilesSlice";

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [profilesInfo, setProfilesInfo] = useState<Profile[]>([]);
  const { accessToken, authenticated, checkTokenAndFetch } = useAuth();
  const router = useRouter();
  const [snack, setSnack] = useState({ open: false, message: "", severity: "error" as "error" | "success" });
  const [loadFailed, setLoadFailed] = useState(false);

  // Menu state: which card's menu is open
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuProfileId, setMenuProfileId] = useState<string | null>(null);

  // Delete confirmation dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [profileToDelete, setProfileToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showError = (message: string) => {
    setLoadFailed(true);
    setSnack({ open: true, message, severity: "error" });
  };

  const closeSnack = (_: unknown, reason?: string) => {
    if (reason === "clickaway") return; // stray clicks shouldn't dismiss it
    setSnack((s) => ({ ...s, open: false }));
  };

  const dispatch = useAppDispatch();

  // ── Menu handlers ──
  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, profileId: string) => {
    event.stopPropagation();
    event.preventDefault();
    setMenuAnchor(event.currentTarget);
    setMenuProfileId(profileId);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setMenuProfileId(null);
  };

  // ── Delete handlers ──
  const handleDeleteClick = () => {
    setProfileToDelete(menuProfileId);
    setDeleteDialogOpen(true);
    handleMenuClose();
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setProfileToDelete(null);
  };

  const handleDeleteConfirm = async () => {
    if (!profileToDelete) return;
    setDeleting(true);
    try {
      // TODO: Replace with real API endpoint
      const res = await checkTokenAndFetch(
        `http://localhost:5000/api/v1/profile/delete-profile`,
        "DELETE", { id: profileToDelete }
      );

      if (res && res.ok) {
        // Remove the card from local state
        setProfilesInfo((prev) => prev.filter((p) => p.id !== profileToDelete));
        setSnack({ open: true, message: "Profile deleted successfully.", severity: "success" });
      } else {
        setSnack({ open: true, message: "Failed to delete the profile. Please try again.", severity: "error" });
      }
    } catch {
      setSnack({ open: true, message: "Couldn't reach the server. Please try again.", severity: "error" });
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
      setProfileToDelete(null);
    }
  };

  // ── Update handler ──
  const handleUpdateClick = () => {
    const profileId = menuProfileId;
    handleMenuClose();
    if (profileId) {
      // Put the profile into the Redux store so the update page can read it
      const profile = profilesInfo.find((p) => p.id === profileId);
      if (profile) dispatch(selectProfile(profile));
      router.push(`/update-profile/${profileId}`);
    }
  };

  useEffect(() => {
    if (!authenticated) {
      router.replace("/");
    }
  }, [authenticated]);

  useEffect(() => {
    if (!accessToken) return;

    const fetchProfilesInfo = async () => {
      setLoading(true);
      setLoadFailed(false);
      try {
        // const res = await fetch(
        //   "http://localhost:5000/api/v1/profile/get-profile",
        //   {
        //     method: "GET",
        //     credentials: "include",
        //     headers: { authorization: `Bearer ${accessToken}` },
        //   },
        // );

        // if (!res.ok) {
        //   showError(
        //     res.status === 401
        //       ? "Your session has expired. Please log in again."
        //       : "Couldn't load your profiles. Please try again.",
        //   );
        //   return;
        // }

        const res = await checkTokenAndFetch(
          "http://localhost:5000/api/v1/profile/get-profile",
          "GET",
        );

        console.log("API response: ", res);

        if (res) {
          const data = await res.json();

          console.log("Data after formatting: ", data);

          setProfilesInfo(Array.isArray(data.profiles) ? data.profiles : []);
        }
      } catch {
        showError(
          "Couldn't reach the server. Check your connection and try again.",
        );
      } finally {
        setLoading(false); // runs on success, failure and exceptions alike
      }
    };

    fetchProfilesInfo();
  }, [accessToken]);

  return (
    <>
      {authenticated && !loading ? (
        <>
          {profilesInfo.length > 0 ? (
            <div className="w-full min-h-screen py-20 px-4">
              <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-5 max-w-7xl mx-auto">
                {profilesInfo.map((profile: Profile) => (
                  <Card
                    sx={{
                      bgcolor: "background.paper",
                      borderRadius: 3,
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      position: "relative",
                    }}
                    key={profile.id}
                  >
                    {/* ── 3-dot menu button ── */}
                    <IconButton
                      aria-label="profile options"
                      onClick={(e) => handleMenuOpen(e, profile.id)}
                      size="small"
                      sx={{
                        position: "absolute",
                        top: 8,
                        right: 8,
                        zIndex: 2,
                        bgcolor: "rgba(0, 0, 0, 0.45)",
                        color: "white",
                        "&:hover": {
                          bgcolor: "rgba(0, 0, 0, 0.65)",
                        },
                      }}
                    >
                      <MoreVertIcon fontSize="small" />
                    </IconButton>

                    {/* Card for profiles */}
                    <CardActionArea
                      sx={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "stretch",
                        height: "100%",
                      }}
                      component={Link}
                      href={`/biodata/${profile.id}`}
                      onClick={() => dispatch(selectProfile(profile))}
                    >
                      <CardMedia
                        component="img"
                        image={profile.image_url}
                        alt={profile.name}
                        sx={{
                          height: 220, // fixed crop height, same for every card
                          width: "100%",
                          objectFit: "cover", // crops to fill the box instead of distorting
                          objectPosition: "center top", // keeps faces near the top in frame
                        }}
                      />
                      <CardContent sx={{ flexGrow: 1 }}>
                        <h1 className="text-center">{profile.name}</h1>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                ))}
                <Card
                  sx={{ bgcolor: "background.paper", borderRadius: 3 }}
                  onClick={() => {
                    router.push("/create-profile");
                  }}
                >
                  <CardActionArea
                    sx={{
                      minHeight: 300,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Stack alignItems="center" spacing={2} sx={{ py: 4 }}>
                      <Box
                        sx={{
                          width: 56,
                          height: 56,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <ControlPointSharpIcon sx={{ fontSize: 60 }} />
                      </Box>
                      <Typography variant="subtitle1" fontWeight={600}>
                        Create a new profile
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        textAlign="center"
                        sx={{ maxWidth: 220 }}
                      >
                        Get started by adding your biodata details
                      </Typography>
                    </Stack>
                  </CardActionArea>
                </Card>
              </div>
            </div>
          ) : loadFailed ? (
            <div className="min-h-screen w-full flex justify-center items-center">
              <Typography color="text.secondary">
                We couldn't load your profiles.
              </Typography>
            </div>
          ) : (
            <div className="min-h-screen w-full flex justify-center items-center p-2.5">
              <Card
                sx={{
                  bgcolor: "background.paper",
                  borderRadius: 3,
                  maxWidth: 320,
                }}
              >
                <CardActionArea
                  sx={{
                    minHeight: 300,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Stack alignItems="center" spacing={2} sx={{ py: 4 }}>
                    <Box
                      sx={{
                        width: 56,
                        height: 56,
                        borderRadius: "50%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <ControlPointSharpIcon sx={{ fontSize: 60 }} />
                    </Box>
                    <Typography variant="subtitle1" fontWeight={600}>
                      Create your first profile
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      textAlign="center"
                      sx={{ maxWidth: 220 }}
                    >
                      Get started by adding your biodata details
                    </Typography>
                  </Stack>
                </CardActionArea>
              </Card>
            </div>
          )}
        </>
      ) : (
        <div className="min-h-screen w-full flex justify-center items-center">
          <CircularProgress aria-label="Loading…" />
        </div>
      )}

      {/* ── Shared dropdown menu (anchored to whichever card's ⋮ was clicked) ── */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <MenuItem onClick={handleUpdateClick}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Update Profile</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleDeleteClick}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText sx={{ color: "error.main" }}>Delete Profile</ListItemText>
        </MenuItem>
      </Menu>

      {/* ── Delete confirmation dialog ── */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
      >
        <DialogTitle>Delete Profile</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this profile?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel} disabled={deleting}>
            No
          </Button>
          <Button
            onClick={handleDeleteConfirm}
            color="error"
            variant="contained"
            disabled={deleting}
          >
            {deleting ? "Deleting…" : "Yes"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snack.open}
        autoHideDuration={6000}
        onClose={closeSnack}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={closeSnack}
          severity={snack.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </>
  );
};

export default Dashboard;
