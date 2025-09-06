import express from "express"
import isAuth from "../middlewares/isAuth.js"
import upload from "../middlewares/multer.js"
import { addComment, addnewPost, bookMarkPost, deletePost, disLikePost, getAllPost, getPostComment, getUserPosts, likePost } from "../controllers/post.controller.js"
const router = express.Router()

router.route('/addpost').post(isAuth,upload.single('image'),addnewPost)
router.route('/all').get(isAuth,getAllPost)
router.route('/userpost/all').get(isAuth,getUserPosts)
router.route('/:id/like').get(isAuth,likePost)
router.route('/:id/dislike').get(isAuth,disLikePost)
router.route('/:id/comment').get(isAuth,addComment)
router.route('/:id/comment/all').get(isAuth,getPostComment)
router.route('/delete/:id').post(isAuth,deletePost)
router.route('/:id/bookmark').post(isAuth,bookMarkPost)

export default router