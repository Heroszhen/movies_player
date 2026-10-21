import { useState, useEffect, useRef } from 'react';
import useMovieStore, { getVideoTypes } from '../../../stores/movieStore';
import usePaginatorStore, { setRoute, setPage, setKeywords, getPaginator } from '../../../stores/paginatorStore';
import { useLocation, NavLink } from 'react-router-dom';
import {
  Box,
  Button,
  TextField,
  Modal,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Pagination,
  Grid,
  InputLabel,
  MenuItem,
  FormControl,
  Select,
  Autocomplete,
} from '@mui/material';
import PreviewIcon from '@mui/icons-material/Preview';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { getActorsName } from '../../../stores/actorStore';
import moment from 'moment';
import ModeEditIcon from '@mui/icons-material/ModeEdit';
import PhotoIcon from '@mui/icons-material/Photo';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import CategoryIcon from '@mui/icons-material/Category';
import { getModalStyle } from '../../../services/data';
import { Controller, useForm } from 'react-hook-form';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import CachedIcon from '@mui/icons-material/Cached';
import FileForm from '../../../components/file_form/FileForm';
import Editor from '../../../components/editor/Editor';
import { deletePhoto } from '../../../stores/fileStore';
import { getCategoriesName } from '../../../stores/categoryStore';
import PaginatorInput from '../../../components/paginator_input/PaginatorInput';
import Tooltip from '@mui/material/Tooltip';

const AdminMovie = () => {
  const reactLocation = useLocation();
  const [actors, setActors] = useState([]);
  const [formType, setFormType] = useState(null);
  const [open, setOpen] = useState(false);
  const handleOpen = () => setOpen(true);
  const handleClose = () => {
    (setOpen(false), toggleForm());
  };
  const [sectionTypes, setSectionTypes] = useState(false);
  const [movieIndex, setMovieIndex] = useState(null);
  const [typeIndex, setTypeIndex] = useState(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    control,
    getValues,
  } = useForm();
  const [openAlert, setOpenAlert] = useState(false);
  const handleClickOpenAlert = () => {
    setOpenAlert(true);
  };
  const handleCloseAlert = () => {
    setOpenAlert(false);
    setMovieIndex(null);
  };
  const [alertTitle, setAlertTitle] = useState(null);
  const [alertContent, setAlertContent] = useState(null);
  const bc = new BroadcastChannel('admin_movie');
  const editorRef = useRef(null);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    getPaginator(reactLocation.pathname);
    setRoute(reactLocation.pathname);

    emptyMovies();
    (async () => {
      await getVideoTypes();
      await getListActors();
      await getListCategories();
    })();

    bc.onmessage = async (event) => {
      if (event.data && event.data.data === 'actor') {
        await getListActors();
      }
      if (event.data && event.data.data === 'category') {
        await getListCategories();
      }
    };

    return () => {
      bc.close();
    };
  }, []);
  const { movies, emptyMovies, getMovies, videoTypes, editVideoType, editMovie, deleteMovie } = useMovieStore();
  const { page, itemsPerPage, total, keywords, route } = usePaginatorStore();

  useEffect(() => {
    (async () => {
      if (route === reactLocation.pathname) {
        await getMovies(page, keywords, false, 'order[id]=desc');
      }
    })();
  }, [page, route, keywords]);

  const getListActors = async () => {
    const results = await getActorsName();
    setActors(results);
  };

  const searchByKeywords = (e) => {
    if (e.type === 'keyup' && e.keyCode === 13) {
      setKeywords(e.target.value);
    } else if (e.type === 'change' && e.target.value === '') {
      setKeywords(e.target.value);
    }
    setPage(1);
  };

  const handleChangePage = async (event, newPage) => {
    if (newPage !== page) {
      setPage(newPage);
    }
  };

  const toggleForm = (type = null, index = null) => {
    if (type !== null) {
      if (type === 1) {
        reset({
          name: index === null ? null : videoTypes[index].name,
        });
      }
      if (type === 2) {
        let releasedAt = null;
        if (index === null || !movies[index].releasedAt) releasedAt = moment(new Date()).format('YYYY-MM-DD');
        else releasedAt = movies[index].releasedAt.split('T')[0];

        reset({
          title: index === null ? '' : movies[index].title,
          releasedAt: releasedAt,
          duration: index === null ? 1 : movies[index].duration,
          link: index === null ? '' : movies[index].link,
          type: index === null ? 4 : movies[index].type.id,
          actors: index === null ? [] : movies[index].actors.map((actor) => actor.id),
          description: index === null ? null : movies[index].description,
          categories: index === null ? [] : movies[index].categories.map((category) => category.id),
          url: index === null ? null : movies[index].url,
        });
      }
      if (type === 3) {
        reset({
          imageFile: null,
        });
      }
      handleOpen();
    }
    setFormType(type);
    setTypeIndex(type === 1 ? index : null);
    setMovieIndex([2, 3].includes(type) ? index : null);
  };

  const onSubmit = async (data) => {
    if (formType === 1) {
      await editVideoType(data, typeIndex === null ? null : videoTypes[typeIndex].id);
    }
    if (formType === 2) {
      const newActors = data.actors.map((id) => `/api/actors/${id}`);
      const newTypes = `/api/video_types/${data.type}`;
      const newCategories = data.categories.map((id) => `/api/categories/${id}`);
      data = {
        ...data,
        actors: newActors,
        type: newTypes,
        categories: newCategories,
        duration: parseInt(data.duration),
        description: editorRef.current.getValue(),
      };
      await editMovie(data, movieIndex === null ? null : movies[movieIndex].id);
    }
    if (formType === 3) {
      if (data['@id']) {
        const oldPhotoId = movies[movieIndex].poster?.id ?? null;
        await editMovie({ poster: data['@id'] }, movies[movieIndex].id);
        if (oldPhotoId) await deletePhoto(oldPhotoId);
      }
    }
    if (movieIndex === null) handleClose();
  };

  const alertDeleteMovie = (index) => {
    setMovieIndex(index);
    setAlertTitle(`Suppression`);
    setAlertContent(`Voulez-vous supprimer la vidéo ${movies[index].id} : ${movies[index].title}`);
    handleClickOpenAlert(true);
  };

  const reloadAll = async () => {
    await getVideoTypes();
    await getMovies(page, keywords);
    await getListActors();
    await getListCategories();
  };

  const getListCategories = async () => {
    const results = await getCategoriesName();
    setCategories(results);
  };

  return (
    <>
      <section id="admin-movie" className="video">
        <div className="container-fluid pt-3">
          <div className="row">
            <div className="col-12 mb-3">
              <h3 className="d-flex align-items-center">
                Vidéos
                <AddCircleIcon className="hero-cursor-pointer ms-3" onClick={() => toggleForm(2)} />
                <CategoryIcon
                  className="hero-cursor-pointer ms-3"
                  onClick={() => {
                    if (sectionTypes) {
                      setSectionTypes(false);
                    } else {
                      setSectionTypes(true);
                    }
                  }}
                />
                <CachedIcon className="hero-cursor-pointer ms-3" onClick={() => reloadAll()} />
              </h3>
            </div>

            {sectionTypes === true && (
              <div className="col-12 mb-3">
                <TableContainer component={Paper}>
                  <Table size="small" aria-label="a dense table">
                    <TableHead>
                      <TableRow>
                        <TableCell>
                          Id
                          <AddCircleIcon
                            className="hero-cursor-pointer"
                            fontSize="small"
                            sx={{ ml: 1 }}
                            onClick={() => toggleForm(1)}
                          />
                        </TableCell>
                        <TableCell>Nom</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {videoTypes.map((type, index) => (
                        <TableRow key={index}>
                          <TableCell component="th" scope="row">
                            {type.id}
                          </TableCell>
                          <TableCell>{type.name}</TableCell>
                          <TableCell>
                            <Button variant="contained" size="small" color="info" onClick={() => toggleForm(1, index)}>
                              Modifier
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </div>
            )}

            <div className="col-12 mb-3">
              <Box component="div" sx={{ mb: 2 }}>
                <TextField
                  type="search"
                  fullWidth={true}
                  placeholder="Rechercher..."
                  size="small"
                  onChange={(e) => searchByKeywords(e)}
                  onKeyUp={(e) => searchByKeywords(e)}
                />
              </Box>
              <TableContainer component={Paper}>
                <Table className="striped responsive">
                  <TableHead sx={{ fontWeight: 'bold' }}>
                    <TableRow>
                      <TableCell>Id</TableCell>
                      <TableCell>Titre</TableCell>
                      <TableCell>Photo</TableCell>
                      <TableCell>Actors</TableCell>
                      <TableCell>Date de sortie</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {movies.map((movie, index) => {
                      return (
                        <TableRow
                          key={index}
                          hover={true}
                          className={index === movieIndex ? 'hero-bg-color-d781b3' : ''}>
                          <TableCell>{movie.id}</TableCell>
                          <TableCell>{movie.title}</TableCell>
                          <TableCell>
                            {movie.poster && (
                              <img
                                src={`${process.env.AWS_FILE_PREFIX}${movie.poster.imageName}`}
                                alt=""
                                className="hero-width-170"
                              />
                            )}
                          </TableCell>
                          <TableCell>
                            {movie?.actors && (
                              <>
                                {movie.actors.map((actor, index) => {
                                  return (
                                    <Box component={'div'} key={index}>
                                      {actor.name}
                                    </Box>
                                  );
                                })}
                              </>
                            )}
                          </TableCell>
                          <TableCell>
                            {movie.releasedAt !== null && moment(movie.releasedAt).format('DD/MM/YYYY')}
                          </TableCell>
                          <TableCell>
                            <Box component="div" style={{ display: 'flex' }}>
                              <Tooltip describeChild title="Visualiser">
                                <NavLink to={`/video/${movie.id}`} className="me-4 mb-4" target="_blank">
                                  <PreviewIcon />
                                </NavLink>
                              </Tooltip>
                              <Tooltip describeChild title="Photo">
                                <PhotoIcon
                                  className="me-4 mb-4 hero-cursor-pointer"
                                  onClick={() => toggleForm(3, index)}
                                />
                              </Tooltip>
                              <Tooltip describeChild title="Modifier">
                                <ModeEditIcon
                                  className="hero-cursor-pointer me-4 mb-4"
                                  onClick={() => toggleForm(2, index)}
                                />
                              </Tooltip>
                              <Tooltip describeChild title="Supprimer">
                                <DeleteForeverIcon
                                  className="hero-cursor-pointer hover:hero-color-ff0000 mb-4"
                                  onClick={() => alertDeleteMovie(index)}
                                />
                              </Tooltip>
                            </Box>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </div>

            <div className="col-12 mb-2">
              <Pagination
                count={Math.ceil(total / itemsPerPage)}
                page={page}
                color="secondary"
                onChange={handleChangePage}
              />
            </div>
            <div className="col-12">
              <PaginatorInput page={page} setPage={setPage} />
            </div>
          </div>
        </div>
      </section>

      <Modal
        open={open}
        onClose={handleClose}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description">
        <Box sx={getModalStyle(formType === 3 ? 500 : 900)} onClick={(e) => e.stopPropagation()}>
          <Typography id="modal-modal-title" variant="h6" component="h2" sx={{ mb: 4 }}>
            {formType === 1 && `Editer un type`}
            {formType === 2 && `${movieIndex === null ? 'Ajouter' : 'Modifier'} une video`}
            {formType === 3 && `Ajouter une image`}
          </Typography>
          {[1, 2].includes(formType) && (
            <form onSubmit={handleSubmit(onSubmit)}>
              {formType === 1 && (
                <>
                  <TextField
                    label="Nom *"
                    type="text"
                    fullWidth={true}
                    sx={{ mb: 2 }}
                    size="small"
                    {...register('name', { required: 'Le champs est obligatoire' })}
                    error={!!errors.name}
                    helperText={errors.name?.message}
                  />
                </>
              )}
              {formType === 2 && (
                <>
                  <TextField
                    label="Titre *"
                    type="text"
                    fullWidth={true}
                    sx={{ mb: 4 }}
                    {...register('title', { required: 'Le champs est obligatoire' })}
                    error={!!errors.title}
                    helperText={errors.title?.message}
                  />
                  <Grid container spacing={1} sx={{ mb: 3 }}>
                    <Grid item xs={12} md={4}>
                      <TextField
                        label="Date de sortie"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                        fullWidth={true}
                        sx={{ mb: 2 }}
                        {...register('releasedAt')}
                      />
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <TextField
                        label="Durée"
                        type="number"
                        fullWidth={true}
                        sx={{ mb: 2 }}
                        {...register('duration')}
                      />
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <FormControl fullWidth error={!!errors.type} sx={{ mb: 4 }}>
                        <InputLabel id="demo-simple-select-label">Type</InputLabel>
                        <Controller
                          name="type"
                          control={control}
                          rules={{ required: 'Le champ est obligatoire' }} // Validation rules
                          render={({ field }) => (
                            <Select {...field} labelId="demo-simple-select-label" id="demo-simple-select" label="Type">
                              {videoTypes.map((type) => (
                                <MenuItem value={type.id} key={type.id}>
                                  {type.name}
                                </MenuItem>
                              ))}
                            </Select>
                          )}
                        />
                        {errors.type && (
                          <Typography variant="caption" color="error" sx={{ mt: 1, ml: 2, display: 'block' }}>
                            {errors.type.message}
                          </Typography>
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Box sx={{ mb: 4 }}>
                        <Controller
                          control={control}
                          name={'actors'}
                          rules={{
                            validate: (value) => value.length > 0 || 'Il faut au moins un acteur', // Custom validation rule
                          }}
                          render={({ field }) => (
                            <Autocomplete
                              multiple
                              sx={{ mb: 2 }}
                              options={actors}
                              getOptionLabel={(option) => option.name}
                              onChange={(event, newValue) => {
                                field.onChange(newValue.map((item) => item.id));
                              }}
                              value={actors.filter((actor) => field.value.includes(actor.id))}
                              renderOption={(props, option) => (
                                <Box component="li" {...props} display="flex" alignItems="center" key={option.id}>
                                  {option.currentPhoto && (
                                    <img
                                      src={`${process.env.AWS_FILE_PREFIX}${option.currentPhoto.imageName}`}
                                      alt={option.name}
                                      style={{ width: 60, marginRight: 10 }}
                                    />
                                  )}
                                  <span>{option.name}</span>
                                </Box>
                              )}
                              renderInput={(params) => (
                                <TextField
                                  {...params}
                                  label="Acteurs *"
                                  error={!!errors.actors}
                                  helperText={errors.actors?.message}
                                />
                              )}
                            />
                          )}
                        />
                      </Box>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Box sx={{ mb: 4 }}>
                        <Controller
                          control={control}
                          name={'categories'}
                          rules={{
                            validate: (value) => value.length > 0 || 'Il faut au moins une catégorie',
                          }}
                          render={({ field }) => (
                            <Autocomplete
                              multiple
                              sx={{ mb: 2 }}
                              options={categories}
                              getOptionLabel={(option) => option.name}
                              onChange={(event, newValue) => {
                                field.onChange(newValue.map((item) => item.id));
                              }}
                              value={categories.filter((category) => field.value.includes(category.id))}
                              renderOption={(props, option) => (
                                <Box component="li" {...props} display="flex" alignItems="center" key={option.id}>
                                  <span>{option.name}</span>
                                </Box>
                              )}
                              renderInput={(params) => (
                                <TextField
                                  {...params}
                                  label="Categories *"
                                  error={!!errors.categories}
                                  helperText={errors.categories?.message}
                                />
                              )}
                            />
                          )}
                        />
                      </Box>
                    </Grid>
                  </Grid>
                  <TextField
                    label="Lien *"
                    multiline
                    rows={4}
                    variant="outlined"
                    fullWidth
                    sx={{ mb: 4 }}
                    size="small"
                    {...register('link', { required: 'Le champs est obligatoire' })}
                    error={!!errors.link}
                    helperText={errors.link?.message}
                  />
                  <TextField
                    label="Url de la page"
                    multiline
                    rows={2}
                    variant="outlined"
                    fullWidth
                    sx={{ mb: 4 }}
                    size="small"
                    {...register('url')}
                    error={!!errors.url}
                    helperText={errors.url?.message}
                  />
                  <Box sx={{ mb: 2 }}>
                    <Editor ref={editorRef} label="Description" value={getValues('description')} height={500} />
                  </Box>
                </>
              )}
              <Box className="sticky bottom-[-20px]">
                <Button variant="contained" type="submit">
                  Envoyer
                </Button>
              </Box>
            </form>
          )}
          {formType === 3 && <FileForm setFile={onSubmit} />}
        </Box>
      </Modal>

      <Dialog
        open={openAlert}
        onClose={handleCloseAlert}
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-description">
        <DialogTitle id="alert-dialog-title">{alertTitle}</DialogTitle>
        <DialogContent>
          <DialogContentText id="alert-dialog-description">{alertContent}</DialogContentText>
        </DialogContent>
        <DialogActions className="d-flex justify-content-between align-items-center">
          <Button
            onClick={() => {
              deleteMovie(movies[movieIndex].id);
              handleCloseAlert();
            }}
            autoFocus
            color="error">
            Oui
          </Button>
          <Button onClick={handleCloseAlert}>Non</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
export default AdminMovie;
